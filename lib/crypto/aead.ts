import { getSodium } from "./sodium";

/**
 * The only shape encrypted data ever takes on the server:
 * XChaCha20-Poly1305 (IETF) with a fresh random 24-byte nonce per item.
 */
export type Sealed = { v: number; n: ArrayBuffer; c: ArrayBuffer };

export const CRYPTO_VERSION = 1;
const KEY_BYTES = 32;

/**
 * "Associated data" binds a ciphertext to what it is (e.g. "page", "mk:pass")
 * so a blob can't be swapped into another slot and still decrypt.
 */
const ad = (context: string) => new TextEncoder().encode(`dear-diary:v${CRYPTO_VERSION}:${context}`);

function toBuffer(u8: Uint8Array): ArrayBuffer {
  return u8.slice().buffer as ArrayBuffer;
}

export class DecryptError extends Error {
  constructor() {
    super("DECRYPT_FAILED");
    this.name = "DecryptError";
  }
}

export async function sealBytes(key: Uint8Array, plaintext: Uint8Array, context: string): Promise<Sealed> {
  const s = await getSodium();
  if (key.length !== KEY_BYTES) throw new Error("BAD_KEY_LENGTH");
  const nonce = s.randombytes_buf(s.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES);
  const c = s.crypto_aead_xchacha20poly1305_ietf_encrypt(plaintext, ad(context), null, nonce, key);
  return { v: CRYPTO_VERSION, n: toBuffer(nonce), c: toBuffer(c) };
}

export async function openBytes(key: Uint8Array, sealed: Sealed, context: string): Promise<Uint8Array> {
  const s = await getSodium();
  if (sealed.v !== CRYPTO_VERSION) throw new DecryptError();
  try {
    return s.crypto_aead_xchacha20poly1305_ietf_decrypt(
      null,
      new Uint8Array(sealed.c),
      ad(context),
      new Uint8Array(sealed.n),
      key,
    );
  } catch {
    // Wrong key, wrong context, or tampered data: all look the same.
    throw new DecryptError();
  }
}

/**
 * Synchronous variants for moments that can't wait (e.g. saving the last
 * keystrokes in the instant before the diary locks). libsodium must already
 * be loaded, which it always is once the diary is unlocked.
 */
let loaded: Awaited<ReturnType<typeof getSodium>> | null = null;
if (typeof window !== "undefined") void getSodium().then((s) => (loaded = s));
export const sodiumReadySync = () => loaded !== null;

export function sealJsonSync(key: Uint8Array, value: unknown, context: string): Sealed {
  const s = loaded;
  if (!s) throw new Error("SODIUM_NOT_READY");
  const nonce = s.randombytes_buf(s.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES);
  const c = s.crypto_aead_xchacha20poly1305_ietf_encrypt(
    new TextEncoder().encode(JSON.stringify(value)),
    ad(context),
    null,
    nonce,
    key,
  );
  return { v: CRYPTO_VERSION, n: toBuffer(nonce), c: toBuffer(c) };
}

export async function sealJson(key: Uint8Array, value: unknown, context: string): Promise<Sealed> {
  return sealBytes(key, new TextEncoder().encode(JSON.stringify(value)), context);
}

export async function openJson<T>(key: Uint8Array, sealed: Sealed, context: string): Promise<T> {
  const bytes = await openBytes(key, sealed, context);
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}

/** Overwrite secret bytes in memory (best effort in JS). */
export async function wipe(bytes: Uint8Array | null | undefined) {
  if (!bytes) return;
  const s = await getSodium();
  s.memzero(bytes);
}
