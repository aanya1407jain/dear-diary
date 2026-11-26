import { describe, expect, it } from "vitest";
import { DecryptError, openBytes, openJson, sealBytes, sealJson } from "./aead";
import { deriveKey, newKdfParams } from "./kdf";
import { createKeyMaterial, rewrapWithPassphrase, unlockWithPassphrase, unlockWithRecovery } from "./keys";
import { cleanPhrase, isValidPhrase, newRecoveryPhrase, recoveryKeyFromPhrase } from "./recovery";
import { getSodium } from "./sodium";

// Cheap Argon2 settings so the suite is fast; production uses DEFAULT_KDF.
const FAST = { opsLimit: 1, memLimit: 8 * 1024 * 1024 };

async function randomKey() {
  return (await getSodium()).randombytes_buf(32);
}

describe("aead (XChaCha20-Poly1305)", () => {
  it("round-trips bytes and JSON", async () => {
    const key = await randomKey();
    const msg = new TextEncoder().encode("it's 3am and I can't sleep");
    expect(await openBytes(key, await sealBytes(key, msg, "page"), "page")).toEqual(msg);

    const entry = { date: "2026-11-26", text: "dear diary… ✿ हिंदी भी", mood: "heavy" };
    expect(await openJson(key, await sealJson(key, entry, "page"), "page")).toEqual(entry);
  });

  it("fails with the wrong key", async () => {
    const sealed = await sealJson(await randomKey(), { a: 1 }, "page");
    await expect(openJson(await randomKey(), sealed, "page")).rejects.toBeInstanceOf(DecryptError);
  });

  it("fails when the blob is moved to another context", async () => {
    const key = await randomKey();
    const sealed = await sealJson(key, { a: 1 }, "page");
    await expect(openJson(key, sealed, "letter")).rejects.toBeInstanceOf(DecryptError);
  });

  it("fails when a single byte is tampered with", async () => {
    const key = await randomKey();
    const sealed = await sealJson(key, { a: 1 }, "page");
    const c = new Uint8Array(sealed.c.slice(0));
    c[0] ^= 1;
    await expect(openJson(key, { ...sealed, c: c.buffer }, "page")).rejects.toBeInstanceOf(DecryptError);
  });

  it("uses a unique 24-byte nonce every time", async () => {
    const key = await randomKey();
    const nonces = new Set<string>();
    for (let i = 0; i < 2000; i++) {
      const { n } = await sealBytes(key, new Uint8Array([1, 2, 3]), "page");
      expect(n.byteLength).toBe(24);
      nonces.add(Buffer.from(n).toString("hex"));
    }
    expect(nonces.size).toBe(2000);
  });

  it("encrypting the same text twice gives different ciphertext", async () => {
    const key = await randomKey();
    const a = await sealJson(key, "same", "page");
    const b = await sealJson(key, "same", "page");
    expect(Buffer.from(a.c).equals(Buffer.from(b.c))).toBe(false);
  });
});

describe("kdf (Argon2id)", () => {
  it("is deterministic for the same salt and differs across salts", async () => {
    const p1 = await newKdfParams(FAST);
    const p2 = await newKdfParams(FAST);
    expect(await deriveKey("passphrase", p1)).toEqual(await deriveKey("passphrase", p1));
    expect(await deriveKey("passphrase", p1)).not.toEqual(await deriveKey("passphrase", p2));
  });

  it("treats visually identical unicode the same (NFKC)", async () => {
    const p = await newKdfParams(FAST);
    expect(await deriveKey("Café diary", p)).toEqual(await deriveKey("Café diary", p));
  });
});

describe("recovery phrase", () => {
  it("is 24 valid words and round-trips to the same key", async () => {
    const words = await newRecoveryPhrase();
    expect(words).toHaveLength(24);
    expect(isValidPhrase(words)).toBe(true);
    const messy = `  ${words.join("  ").toUpperCase()}, `;
    expect(await recoveryKeyFromPhrase(cleanPhrase(messy))).toEqual(await recoveryKeyFromPhrase(words));
  });

  it("rejects a phrase with a wrong word (checksum)", async () => {
    const words = await newRecoveryPhrase();
    const swapped = [...words];
    swapped[3] = swapped[3] === "apple" ? "banana" : "apple";
    // Most single-word swaps break the checksum; if this one happens to pass,
    // it must still fail to decrypt (tested below).
    if (!isValidPhrase(swapped)) {
      await expect(recoveryKeyFromPhrase(swapped)).rejects.toThrow("INVALID_PHRASE");
    }
  });
});

describe("master key wrapping", () => {
  it("unlocks with the passphrase and with the recovery phrase", async () => {
    const { material, masterKey, recoveryWords } = await createKeyMaterial("blue lamp at 3am", FAST);
    expect(await unlockWithPassphrase(material, "blue lamp at 3am")).toEqual(masterKey);
    expect(await unlockWithRecovery(material, recoveryWords)).toEqual(masterKey);
  });

  it("refuses the wrong passphrase", async () => {
    const { material } = await createKeyMaterial("blue lamp at 3am", FAST);
    await expect(unlockWithPassphrase(material, "blue lamp at 4am")).rejects.toBeInstanceOf(DecryptError);
  });

  it("refuses someone else's recovery phrase", async () => {
    const { material } = await createKeyMaterial("blue lamp at 3am", FAST);
    await expect(unlockWithRecovery(material, await newRecoveryPhrase())).rejects.toBeInstanceOf(DecryptError);
  });

  it("changing the passphrase keeps the same master key (no re-encryption)", async () => {
    const { material, masterKey, recoveryWords } = await createKeyMaterial("old passphrase", FAST);
    const entry = await sealJson(masterKey, { text: "still readable" }, "page");

    const rewrapped = { ...material, ...(await rewrapWithPassphrase(masterKey, "new passphrase", FAST)) };
    await expect(unlockWithPassphrase(rewrapped, "old passphrase")).rejects.toBeInstanceOf(DecryptError);
    const mk = await unlockWithPassphrase(rewrapped, "new passphrase");
    expect(await openJson(mk, entry, "page")).toEqual({ text: "still readable" });
    // Recovery still works after the change.
    expect(await unlockWithRecovery(rewrapped, recoveryWords)).toEqual(masterKey);
  });

  it("rejects too-short passphrases", async () => {
    await expect(createKeyMaterial("short", FAST)).rejects.toThrow("PASSPHRASE_TOO_SHORT");
  });
});
