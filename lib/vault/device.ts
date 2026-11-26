"use client";

import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { DecryptError, openBytes, sealBytes, wipe, type Sealed } from "@/lib/crypto/aead";
import { deriveKey, newKdfParams, PIN_KDF, type KdfParams } from "@/lib/crypto/kdf";

/**
 * Layer C — quick lock on this device.
 *
 * After the first passphrase unlock, the master key can be kept on this
 * device wrapped twice:
 *   1. with a key from the PIN (Argon2id) or from biometrics (WebAuthn PRF),
 *   2. then with a non-extractable AES key that only this browser can use.
 * 10 wrong PINs wipes the local copy. The diary itself is untouched: it's
 * still in the cloud behind the passphrase.
 */

export const MAX_PIN_ATTEMPTS = 10;

type DeviceWrapped = { iv: ArrayBuffer; ct: ArrayBuffer };

type QuickLockRecord = {
  userId: string;
  deviceKey: CryptoKey;
  failures: number;
  pin?: { kdf: KdfParams; length: number; wrapped: DeviceWrapped };
  bio?: { credentialId: ArrayBuffer; prfSalt: ArrayBuffer; wrapped: DeviceWrapped };
};

export type Prefs = {
  /** Lock after this many idle minutes. 0 = never. */
  autoLockMinutes: number;
  /** Lock as soon as the tab is hidden / app backgrounded. */
  lockOnHide: boolean;
  /** Soft pen-scratch sound while typing. Off by default. */
  penSounds: boolean;
  /** Page / cover sounds. */
  sounds: boolean;
  /** 3am mode: dim room + lamp. "auto" follows the hours below. */
  night: "auto" | "on" | "off";
  nightFrom: number; // hour, 0–23
  nightTo: number;
  /** Background sound while writing. */
  ambient: "none" | "rain" | "fan" | "lofi";
  ambientVolume: number; // 0–1
  /** "A year ago you wrote…" note. Off by default. */
  onThisDay: boolean;
};

export const DEFAULT_PREFS: Prefs = {
  autoLockMinutes: 2,
  lockOnHide: true,
  penSounds: false,
  sounds: true,
  night: "auto",
  nightFrom: 23,
  nightTo: 5,
  ambient: "none",
  ambientVolume: 0.25,
  onThisDay: false,
};

/** Is it 3am-mode time right now? */
export function isNight(p: Prefs, now = new Date()): boolean {
  if (p.night === "on") return true;
  if (p.night === "off") return false;
  const h = now.getHours();
  return p.nightFrom > p.nightTo ? h >= p.nightFrom || h < p.nightTo : h >= p.nightFrom && h < p.nightTo;
}

interface DeviceDB extends DBSchema {
  quicklock: { key: string; value: QuickLockRecord };
  prefs: { key: string; value: Prefs };
}

let dbPromise: Promise<IDBPDatabase<DeviceDB>> | null = null;
function db() {
  dbPromise ??= openDB<DeviceDB>("dear-diary-device", 1, {
    upgrade(d) {
      d.createObjectStore("quicklock", { keyPath: "userId" });
      d.createObjectStore("prefs");
    },
  });
  return dbPromise;
}

// ---------- prefs ----------

export async function getPrefs(userId: string): Promise<Prefs> {
  return { ...DEFAULT_PREFS, ...((await (await db()).get("prefs", userId)) ?? {}) };
}

export async function setPrefs(userId: string, prefs: Prefs) {
  await (await db()).put("prefs", prefs, userId);
}

// ---------- helpers ----------

const pack = (s: Sealed) => {
  const out = new Uint8Array(1 + 24 + s.c.byteLength);
  out[0] = s.v;
  out.set(new Uint8Array(s.n), 1);
  out.set(new Uint8Array(s.c), 25);
  return out;
};
const unpack = (b: Uint8Array): Sealed => ({
  v: b[0],
  n: b.slice(1, 25).buffer,
  c: b.slice(25).buffer,
});

async function deviceWrap(deviceKey: CryptoKey, inner: Sealed): Promise<DeviceWrapped> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, deviceKey, pack(inner));
  return { iv: iv.buffer, ct };
}

async function deviceUnwrap(deviceKey: CryptoKey, w: DeviceWrapped): Promise<Sealed> {
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: w.iv }, deviceKey, w.ct);
  return unpack(new Uint8Array(plain));
}

async function getRecord(userId: string) {
  return (await db()).get("quicklock", userId);
}

async function ensureRecord(userId: string): Promise<QuickLockRecord> {
  const existing = await getRecord(userId);
  if (existing) return existing;
  const deviceKey = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
  return { userId, deviceKey, failures: 0 };
}

// ---------- public API ----------

export type QuickLockInfo = { pin: { length: number } | null; bio: boolean; failures: number };

export async function quickLockInfo(userId: string): Promise<QuickLockInfo | null> {
  const r = await getRecord(userId);
  if (!r || (!r.pin && !r.bio)) return null;
  return { pin: r.pin ? { length: r.pin.length } : null, bio: !!r.bio, failures: r.failures };
}

export async function enablePin(userId: string, masterKey: Uint8Array, pin: string) {
  if (!/^\d{4,6}$/.test(pin)) throw new Error("PIN_FORMAT");
  const rec = await ensureRecord(userId);
  const kdf = await newKdfParams(PIN_KDF);
  const pinKey = await deriveKey(pin, kdf);
  const inner = await sealBytes(pinKey, masterKey, "mk:pin");
  await wipe(pinKey);
  rec.pin = { kdf, length: pin.length, wrapped: await deviceWrap(rec.deviceKey, inner) };
  rec.failures = 0;
  await (await db()).put("quicklock", rec);
}

export type PinResult =
  | { ok: true; masterKey: Uint8Array }
  | { ok: false; reason: "wrong"; remaining: number }
  | { ok: false; reason: "wiped" | "none" };

export async function unlockWithPin(userId: string, pin: string): Promise<PinResult> {
  const rec = await getRecord(userId);
  if (!rec?.pin) return { ok: false, reason: "none" };
  const pinKey = await deriveKey(pin, rec.pin.kdf);
  try {
    const inner = await deviceUnwrap(rec.deviceKey, rec.pin.wrapped);
    const masterKey = await openBytes(pinKey, inner, "mk:pin");
    if (rec.failures !== 0) {
      rec.failures = 0;
      await (await db()).put("quicklock", rec);
    }
    return { ok: true, masterKey };
  } catch (e) {
    if (!(e instanceof DecryptError)) throw e;
    rec.failures += 1;
    if (rec.failures >= MAX_PIN_ATTEMPTS) {
      await forgetDevice(userId);
      return { ok: false, reason: "wiped" };
    }
    await (await db()).put("quicklock", rec);
    return { ok: false, reason: "wrong", remaining: MAX_PIN_ATTEMPTS - rec.failures };
  } finally {
    await wipe(pinKey);
  }
}

/** Remove every locally stored copy of the key for this account. */
export async function forgetDevice(userId: string) {
  await (await db()).delete("quicklock", userId);
}

export async function removePin(userId: string) {
  const rec = await getRecord(userId);
  if (!rec) return;
  delete rec.pin;
  if (!rec.bio) return forgetDevice(userId);
  await (await db()).put("quicklock", rec);
}

// ---------- biometrics (WebAuthn PRF) ----------

type PrfOutputs = {
  prf?: { enabled?: boolean; results?: { first?: ArrayBuffer } };
};

function prfExtension(salt: ArrayBuffer) {
  return { prf: { eval: { first: salt } } } as AuthenticationExtensionsClientInputs;
}

/** Is a platform authenticator (fingerprint/face/Windows Hello) available? */
export async function biometricsAvailable(): Promise<boolean> {
  if (typeof window === "undefined" || !window.PublicKeyCredential) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

async function prfSecret(credentialId: ArrayBuffer, prfSalt: ArrayBuffer): Promise<Uint8Array> {
  const cred = (await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials: [{ id: credentialId, type: "public-key" }],
      userVerification: "required",
      timeout: 60_000,
      extensions: prfExtension(prfSalt),
    },
  })) as PublicKeyCredential | null;
  const first = (cred?.getClientExtensionResults() as PrfOutputs | undefined)?.prf?.results?.first;
  if (!first) throw new Error("PRF_UNSUPPORTED");
  return new Uint8Array(first);
}

/**
 * Register a passkey on this device and use its PRF output as a wrapping key.
 * Nothing about the person goes into the passkey (no name, no email).
 */
export async function enableBiometrics(userId: string, masterKey: Uint8Array) {
  const prfSalt = crypto.getRandomValues(new Uint8Array(32)).buffer;
  const cred = (await navigator.credentials.create({
    publicKey: {
      rp: { name: "Dear Diary" },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "diary", displayName: "Diary" },
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
        residentKey: "discouraged",
      },
      timeout: 60_000,
      extensions: prfExtension(prfSalt),
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error("CANCELLED");
  const ext = cred.getClientExtensionResults() as PrfOutputs;
  if (ext.prf?.enabled === false) throw new Error("PRF_UNSUPPORTED");

  const secret = await prfSecret(cred.rawId, prfSalt);
  const rec = await ensureRecord(userId);
  const inner = await sealBytes(secret, masterKey, "mk:bio");
  await wipe(secret);
  rec.bio = { credentialId: cred.rawId, prfSalt, wrapped: await deviceWrap(rec.deviceKey, inner) };
  await (await db()).put("quicklock", rec);
}

export async function unlockWithBiometrics(userId: string): Promise<Uint8Array> {
  const rec = await getRecord(userId);
  if (!rec?.bio) throw new Error("NO_BIOMETRICS");
  const secret = await prfSecret(rec.bio.credentialId, rec.bio.prfSalt);
  try {
    const inner = await deviceUnwrap(rec.deviceKey, rec.bio.wrapped);
    return await openBytes(secret, inner, "mk:bio");
  } finally {
    await wipe(secret);
  }
}

export async function removeBiometrics(userId: string) {
  const rec = await getRecord(userId);
  if (!rec) return;
  delete rec.bio;
  if (!rec.pin) return forgetDevice(userId);
  await (await db()).put("quicklock", rec);
}
