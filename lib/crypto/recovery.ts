import { entropyToMnemonic, mnemonicToEntropy, validateMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";
import { getSodium } from "./sodium";

/**
 * The recovery phrase: 24 standard BIP39 words = 256 random bits + checksum.
 * It's already full-strength randomness, so it needs no slow KDF; we just
 * hash it with a fixed label to get the recovery key.
 */
export async function newRecoveryPhrase(): Promise<string[]> {
  const s = await getSodium();
  return entropyToMnemonic(s.randombytes_buf(32), wordlist).split(" ");
}

export function cleanPhrase(input: string | string[]): string[] {
  const raw = Array.isArray(input) ? input.join(" ") : input;
  return raw
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function isValidPhrase(words: string[]): boolean {
  return words.length === 24 && validateMnemonic(words.join(" "), wordlist);
}

/** Words not in the list (to highlight typos as the user types). */
export function unknownWords(words: string[]): string[] {
  const set = new Set(wordlist);
  return words.filter((w) => !set.has(w));
}

export async function recoveryKeyFromPhrase(words: string[]): Promise<Uint8Array> {
  if (!isValidPhrase(words)) throw new Error("INVALID_PHRASE");
  const s = await getSodium();
  const entropy = mnemonicToEntropy(words.join(" "), wordlist);
  const key = s.crypto_generichash(32, entropy, new TextEncoder().encode("dear-diary:recovery:v1"));
  s.memzero(entropy);
  return key;
}

export { wordlist };
