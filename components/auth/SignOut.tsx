"use client";

import { useState } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import { clearPhotoCache } from "@/lib/decor/assets";
import { clearAllLocalData, pendingSaves } from "@/lib/sync/store";
import { forgetDevice } from "@/lib/vault/device";
import { useVault } from "@/lib/vault/VaultProvider";

/**
 * Sign out of the account on this device. Locks the diary first (saving the
 * last words), then makes the device forget everything: the PIN / fingerprint
 * copy of the key and the cached (encrypted) pages. The diary itself stays
 * safe in the cloud, still encrypted.
 */
export function useSignOut() {
  const { signOut } = useAuthActions();
  const vault = useVault();
  return async ({ force = false } = {}): Promise<"done" | { unsynced: number }> => {
    const uid = vault.userId;
    await vault.lock();
    const waiting = await pendingSaves().catch(() => 0);
    if (waiting > 0 && !force) return { unsynced: waiting };
    if (uid) await forgetDevice(uid).catch(() => {});
    await clearAllLocalData().catch(() => {});
    clearPhotoCache();
    try {
      sessionStorage.removeItem("dd-return");
    } catch {}
    await signOut();
    // A full page load, so nothing from this session stays in memory.
    window.location.assign("/login");
    return "done";
  };
}

/** Sign out with a short "are you sure" (and a warning if something hasn't synced). */
export function SignOutButton({ compact = false }: { compact?: boolean }) {
  const signOut = useSignOut();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [unsynced, setUnsynced] = useState(0);
  const [failed, setFailed] = useState(false);

  const go = async (force: boolean) => {
    setBusy(true);
    setFailed(false);
    try {
      const r = await signOut({ force });
      if (r !== "done") {
        setUnsynced(r.unsynced);
        setBusy(false);
      }
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  if (!asking)
    return (
      <button type="button" onClick={() => setAsking(true)} className={compact ? "font-hand text-lg text-ink-soft underline underline-offset-4 hover:text-ink" : "rounded-full px-4 py-0.5 font-hand text-xl text-[#a2342f] ring-1 ring-[#a2342f]/50 hover:bg-[#a2342f]/10"}>
        sign out
      </button>
    );

  return (
    <div className="space-y-2 rounded-lg p-3 text-left font-hand text-lg leading-6 text-ink ring-1 ring-ink/15" role="alertdialog" aria-label="Sign out">
      {unsynced > 0 ? (
        <p className="text-[#a2342f]">
          {unsynced} {unsynced === 1 ? "page hasn't" : "pages haven't"} reached the cloud yet (are you offline?). If you sign out now, those words are lost.
        </p>
      ) : (
        <p>Sign out on this device? It will forget your PIN and its saved copy of your pages. Your diary stays safe in the cloud; to come back you need your account login and your diary passphrase.</p>
      )}
      {failed && <p className="text-[#a2342f]">Couldn&apos;t sign out. Check your connection and try again.</p>}
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={busy} onClick={() => void go(unsynced > 0)} className="rounded-full bg-[#a2342f] px-4 py-0.5 text-paper disabled:opacity-60">
          {busy ? "signing out…" : unsynced > 0 ? "sign out anyway" : "yes, sign out"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setAsking(false);
            setUnsynced(0);
          }}
          className="underline underline-offset-4"
        >
          stay
        </button>
      </div>
    </div>
  );
}
