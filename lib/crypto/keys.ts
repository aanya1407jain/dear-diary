import { openBytes, sealBytes, wipe, type Sealed } from "./aead";
import { deriveKey, newKdfParams, type KdfParams } from "./kdf";
import { newRecoveryPhrase, recoveryKeyFromPhrase } from "./recovery";
import { getSodium } from "./sodium";

/**
 * Layer B: the diary key.
 *
 *   passphrase ──Argon2id──▶ passKey ──wraps──▶ masterKey ◀──wraps── recoveryKey ◀── 24 words
 *
 * Only the two wrapped copies (+ salt/params) go to the server. The
 * master key encrypts everything else and never leaves the device unwrapped.
 * Changing the passphrase re-wraps the master key; entries stay as they are.
 */
export type KeyMaterial = {
  kdf: KdfParams;
  wrappedMasterKey: Sealed;
  wrappedRecoveryKey: Sealed;
};

/**
 * One-way value derived from the master key. The server keeps only its
 * SHA-256 and asks for it before letting the passphrase wrap be replaced.
 */
export async function masterKeyProof(masterKey: Uint8Array): Promise<ArrayBuffer> {
  const s = await getSodium();
  const proof = s.crypto_generichash(32, masterKey, new TextEncoder().encode("dear-diary:proof:v1"));
  return proof.slice().buffer as ArrayBuffer;
}

const CTX_PASS = "mk:passphrase";
const CTX_RECOVERY = "mk:recovery";

export const MIN_PASSPHRASE_LENGTH = 8;

export async function createKeyMaterial(passphrase: string, kdfCost?: { opsLimit: number; memLimit: number }) {
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) throw new Error("PASSPHRASE_TOO_SHORT");
  const s = await getSodium();
  const masterKey = s.randombytes_buf(32);
  const kdf = await newKdfParams(kdfCost);
  const passKey = await deriveKey(passphrase, kdf);
  const words = await newRecoveryPhrase();
  const recoveryKey = await recoveryKeyFromPhrase(words);

  const material: KeyMaterial = {
    kdf,
    wrappedMasterKey: await sealBytes(passKey, masterKey, CTX_PASS),
    wrappedRecoveryKey: await sealBytes(recoveryKey, masterKey, CTX_RECOVERY),
  };
  await wipe(passKey);
  await wipe(recoveryKey);
  return { material, masterKey, recoveryWords: words };
}

/** Throws DecryptError if the passphrase is wrong. */
export async function unlockWithPassphrase(material: Pick<KeyMaterial, "kdf" | "wrappedMasterKey">, passphrase: string) {
  const passKey = await deriveKey(passphrase, material.kdf);
  try {
    return await openBytes(passKey, material.wrappedMasterKey, CTX_PASS);
  } finally {
    await wipe(passKey);
  }
}

/** Throws if the phrase is invalid (Error) or doesn't match (DecryptError). */
export async function unlockWithRecovery(material: Pick<KeyMaterial, "wrappedRecoveryKey">, words: string[]) {
  const recoveryKey = await recoveryKeyFromPhrase(words);
  try {
    return await openBytes(recoveryKey, material.wrappedRecoveryKey, CTX_RECOVERY);
  } finally {
    await wipe(recoveryKey);
  }
}

/** New passphrase → new salt + re-wrapped master key. Recovery phrase unchanged. */
export async function rewrapWithPassphrase(
  masterKey: Uint8Array,
  newPassphrase: string,
  kdfCost?: { opsLimit: number; memLimit: number },
) {
  if (newPassphrase.length < MIN_PASSPHRASE_LENGTH) throw new Error("PASSPHRASE_TOO_SHORT");
  const kdf = await newKdfParams(kdfCost);
  const passKey = await deriveKey(newPassphrase, kdf);
  const wrappedMasterKey = await sealBytes(passKey, masterKey, CTX_PASS);
  await wipe(passKey);
  return { kdf, wrappedMasterKey };
}
