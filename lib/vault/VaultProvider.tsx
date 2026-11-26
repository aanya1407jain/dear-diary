"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { wipe } from "@/lib/crypto/aead";
import {
  createKeyMaterial,
  masterKeyProof,
  rewrapWithPassphrase,
  unlockWithPassphrase,
  unlockWithRecovery,
} from "@/lib/crypto/keys";
import {
  DEFAULT_PREFS,
  getPrefs,
  quickLockInfo,
  unlockWithBiometrics,
  unlockWithPin,
  type PinResult,
  type Prefs,
  type QuickLockInfo,
} from "./device";

export type VaultStatus = "loading" | "needs-setup" | "locked" | "unlocked";

type PendingSetup = Awaited<ReturnType<typeof createKeyMaterial>>;

type VaultApi = {
  status: VaultStatus;
  userId: string | null;
  quickLock: QuickLockInfo | null;
  prefs: Prefs;
  refreshDevice: () => Promise<void>;
  /** Make keys locally. Nothing is uploaded until `commitSetup`. */
  prepareSetup: (passphrase: string) => Promise<string[]>;
  commitSetup: () => Promise<void>;
  unlockPassphrase: (passphrase: string) => Promise<boolean>;
  unlockPin: (pin: string) => Promise<PinResult>;
  unlockBiometrics: () => Promise<boolean>;
  /** Recovery: unlock with 24 words and set a new passphrase in one go. */
  recover: (words: string[], newPassphrase: string) => Promise<void>;
  changePassphrase: (current: string, next: string) => Promise<boolean>;
  /** Locks now; resolves once before-lock saves are on disk (max ~0.8 s). */
  lock: () => Promise<void>;
  /** Use the master key without letting it escape into React state. */
  withMasterKey: <T>(fn: (key: Uint8Array) => Promise<T>) => Promise<T>;
  /** Same, synchronously (throws if locked). */
  withMasterKeySync: <T>(fn: (key: Uint8Array) => T) => T;
  /**
   * Run `fn` with the key right before every lock (e.g. to encrypt and stash
   * unsaved words). Must be synchronous. Returns an unsubscribe function.
   */
  onBeforeLock: (fn: (key: Uint8Array) => void | Promise<unknown>) => () => void;
};

const VaultContext = createContext<VaultApi | null>(null);

export function useVault() {
  const v = useContext(VaultContext);
  if (!v) throw new Error("useVault outside VaultProvider");
  return v;
}

export function VaultProvider({ children }: { children: ReactNode }) {
  const me = useQuery(api.users.me);
  const material = useQuery(api.keyMaterial.get, me ? {} : "skip");
  const createMaterial = useMutation(api.keyMaterial.create);
  const setPassphrase = useMutation(api.keyMaterial.setPassphrase);

  // The master key lives only here, in memory, never in React state.
  const keyRef = useRef<Uint8Array | null>(null);
  const pendingRef = useRef<PendingSetup | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [quickLock, setQuickLock] = useState<QuickLockInfo | null>(null);
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);
  const [deviceLoaded, setDeviceLoaded] = useState(false);

  const userId = me?.userId ?? null;

  const refreshDevice = useCallback(async () => {
    if (!userId) return;
    const [ql, p] = await Promise.all([quickLockInfo(userId), getPrefs(userId)]);
    setQuickLock(ql);
    setPrefsState(p);
    setDeviceLoaded(true);
  }, [userId]);

  useEffect(() => {
    // Reading IndexedDB is async; state lands when it resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshDevice();
  }, [refreshDevice]);

  const adopt = useCallback((key: Uint8Array) => {
    void wipe(keyRef.current);
    keyRef.current = key;
    setUnlocked(true);
  }, []);

  const beforeLock = useRef(new Set<(key: Uint8Array) => void | Promise<unknown>>());

  const lock = useCallback(() => {
    const key = keyRef.current;
    const writes: Promise<unknown>[] = [];
    if (key) {
      for (const fn of beforeLock.current) {
        try {
          const r = fn(key);
          if (r) writes.push(r.catch(() => {}));
        } catch {
          // never let a save hook stop the lock
        }
      }
    }
    void wipe(keyRef.current);
    keyRef.current = null;
    pendingRef.current = null;
    setUnlocked(false);
    return Promise.race([Promise.all(writes).then(() => {}), new Promise<void>((r) => setTimeout(r, 800))]);
  }, []);

  const status: VaultStatus = unlocked
    ? "unlocked"
    : me === undefined || (me && material === undefined) || (userId && !deviceLoaded)
      ? "loading"
      : !material
        ? "needs-setup"
        : "locked";

  const api_: VaultApi = useMemo(
    () => ({
      status,
      userId,
      quickLock,
      prefs,
      refreshDevice,

      async prepareSetup(passphrase) {
        const pending = await createKeyMaterial(passphrase);
        pendingRef.current = pending;
        return pending.recoveryWords;
      },

      async commitSetup() {
        const pending = pendingRef.current;
        if (!pending) throw new Error("NO_PENDING_SETUP");
        await createMaterial({
          ...pending.material,
          proof: await masterKeyProof(pending.masterKey),
        });
        pending.recoveryWords.fill("");
        pendingRef.current = null;
        adopt(pending.masterKey);
      },

      async unlockPassphrase(passphrase) {
        if (!material) return false;
        try {
          adopt(await unlockWithPassphrase(material, passphrase));
          return true;
        } catch {
          return false;
        }
      },

      async unlockPin(pin) {
        if (!userId) return { ok: false, reason: "none" };
        const r = await unlockWithPin(userId, pin);
        if (r.ok) adopt(r.masterKey);
        await refreshDevice();
        return r;
      },

      async unlockBiometrics() {
        if (!userId) return false;
        try {
          adopt(await unlockWithBiometrics(userId));
          return true;
        } catch {
          return false;
        }
      },

      async recover(words, newPassphrase) {
        if (!material) throw new Error("NOT_SET_UP");
        const mk = await unlockWithRecovery(material, words);
        const rewrapped = await rewrapWithPassphrase(mk, newPassphrase);
        await setPassphrase({ ...rewrapped, proof: await masterKeyProof(mk) });
        adopt(mk);
      },

      async changePassphrase(current, next) {
        if (!material) return false;
        let mk: Uint8Array;
        try {
          mk = await unlockWithPassphrase(material, current);
        } catch {
          return false;
        }
        const rewrapped = await rewrapWithPassphrase(mk, next);
        await setPassphrase({ ...rewrapped, proof: await masterKeyProof(mk) });
        await wipe(mk);
        return true;
      },

      lock,

      async withMasterKey(fn) {
        if (!keyRef.current) throw new Error("LOCKED");
        return fn(keyRef.current);
      },

      withMasterKeySync(fn) {
        if (!keyRef.current) throw new Error("LOCKED");
        return fn(keyRef.current);
      },

      onBeforeLock(fn) {
        beforeLock.current.add(fn);
        return () => {
          beforeLock.current.delete(fn);
        };
      },
    }),
    [status, userId, quickLock, prefs, refreshDevice, material, createMaterial, setPassphrase, adopt, lock],
  );

  // ---- auto-lock: hidden tab, app backgrounded, or idle ----
  useEffect(() => {
    if (!unlocked) return;
    const onHide = () => {
      if (document.visibilityState === "hidden" && prefs.lockOnHide) lock();
    };
    const onPageHide = () => lock();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);

    let timer: ReturnType<typeof setTimeout> | undefined;
    const ms = prefs.autoLockMinutes * 60_000;
    const reset = () => {
      if (!ms) return;
      clearTimeout(timer);
      timer = setTimeout(lock, ms);
    };
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();

    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
      events.forEach((e) => window.removeEventListener(e, reset));
      clearTimeout(timer);
    };
  }, [unlocked, prefs, lock]);

  // Lock if the account signs out underneath us.
  useEffect(() => {
    // Syncing with an external event (session ended elsewhere), so this is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (me === null) lock();
  }, [me, lock]);

  return <VaultContext.Provider value={api_}>{children}</VaultContext.Provider>;
}
