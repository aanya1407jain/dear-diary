import { getSodium } from "./sodium";

/** Stored on the server next to the wrapped key. Not secret. */
export type KdfParams = {
  alg: "argon2id13";
  opsLimit: number;
  memLimit: number;
  salt: ArrayBuffer;
};

/**
 * Argon2id, 3 passes over 64 MiB: ~0.2 s on a laptop, ~1 s on a mid-range
 * phone. Strong enough that guessing passphrases offline is very slow,
 * light enough to not crash low-memory phones.
 */
export const DEFAULT_KDF = { opsLimit: 3, memLimit: 64 * 1024 * 1024 } as const;

/** Lighter params for the on-device PIN (that copy is also wrapped by a non-extractable device key). */
export const PIN_KDF = { opsLimit: 2, memLimit: 32 * 1024 * 1024 } as const;

export async function newKdfParams(
  cost: { opsLimit: number; memLimit: number } = DEFAULT_KDF,
): Promise<KdfParams> {
  const s = await getSodium();
  const salt = s.randombytes_buf(s.crypto_pwhash_SALTBYTES);
  return { alg: "argon2id13", ...cost, salt: salt.slice().buffer as ArrayBuffer };
}

/** Normalise so "Café" typed on iPhone and Android derive the same key. */
export function normalizeSecret(secret: string): string {
  return secret.normalize("NFKC");
}

/** Derive a 32-byte key from a passphrase or PIN. Runs on the device only. */
export async function deriveKey(secret: string, params: KdfParams): Promise<Uint8Array> {
  const s = await getSodium();
  if (params.alg !== "argon2id13") throw new Error("UNSUPPORTED_KDF");
  return s.crypto_pwhash(
    32,
    normalizeSecret(secret),
    new Uint8Array(params.salt),
    params.opsLimit,
    params.memLimit,
    s.crypto_pwhash_ALG_ARGON2ID13,
  );
}
