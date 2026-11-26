import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Everything the user writes is stored as a `sealed` blob: ciphertext made on
 * the device with XChaCha20-Poly1305 under the user's master key. The server
 * only sees ids, ordering keys, revision numbers and timestamps.
 *
 * Convex has no row-level security, so every function goes through the
 * owner checks in `convex/lib/owner.ts` instead (see that file).
 */
export const sealed = v.object({
  /** Crypto format version, so we can migrate algorithms later. */
  v: v.number(),
  /** 24-byte random nonce, unique per encryption. */
  n: v.bytes(),
  /** Ciphertext + 16-byte auth tag. */
  c: v.bytes(),
});

export default defineSchema({
  /** App users. Deliberately empty: emails live inside the auth components. */
  users: defineTable({}),

  /**
   * The diary key material. None of it can decrypt anything without the
   * passphrase or the 24-word recovery phrase, which never leave the device.
   */
  keyMaterial: defineTable({
    userId: v.id("users"),
    kdf: v.object({
      alg: v.literal("argon2id13"),
      opsLimit: v.number(),
      memLimit: v.number(),
      salt: v.bytes(),
    }),
    /** Master key wrapped with the passphrase-derived key. */
    wrappedMasterKey: sealed,
    /** Master key wrapped with the recovery-phrase key. */
    wrappedRecoveryKey: sealed,
    /**
     * SHA-256 of a one-way "proof" derived from the master key. Changing the
     * passphrase requires the proof, so someone with only the account login
     * can't overwrite the wrapped key and lock the owner out.
     */
    proofHash: v.bytes(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  /** Encrypted app settings (auto-lock time, 3am hours, sounds…). */
  profiles: defineTable({
    userId: v.id("users"),
    data: sealed,
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  /** A diary: encrypted cover, size, paper, ink, theme, title. */
  diaries: defineTable({
    userId: v.id("users"),
    /** Opaque fractional-index key for shelf order. Not a date. */
    orderKey: v.string(),
    data: sealed,
    rev: v.number(),
    updatedAt: v.number(),
  }).index("by_user_order", ["userId", "orderKey"]),

  /**
   * One day's entry (date + text), encrypted. Pages are not stored: the
   * client lays entries out onto pages itself (lib/paginate), so editing an
   * early page never rewrites later rows.
   */
  entries: defineTable({
    userId: v.id("users"),
    diaryId: v.id("diaries"),
    /** Opaque fractional-index key for order. Not derived from the date. */
    orderKey: v.string(),
    data: sealed,
    /** Bumped on every write; used for per-entry conflict detection. */
    rev: v.number(),
    updatedAt: v.number(),
  })
    .index("by_diary_order", ["diaryId", "orderKey"])
    .index("by_user", ["userId"]),

  /**
   * Stickers, washi, doodles, photos placed on a page ("front", "page:7"…).
   * The whole layout is one encrypted blob per page; the server can't see
   * what's on it, only that a page has decorations.
   */
  decorations: defineTable({
    userId: v.id("users"),
    diaryId: v.id("diaries"),
    pageKey: v.string(),
    data: sealed,
    rev: v.number(),
    updatedAt: v.number(),
  })
    .index("by_diary", ["diaryId"])
    .index("by_diary_page", ["diaryId", "pageKey"]),

  /** Ribbon + sticky tabs. Name, colour and target page are all encrypted. */
  bookmarks: defineTable({
    userId: v.id("users"),
    diaryId: v.id("diaries"),
    data: sealed,
    rev: v.number(),
    updatedAt: v.number(),
  }).index("by_diary", ["diaryId"]),

  /** Unsent letters. */
  letters: defineTable({
    userId: v.id("users"),
    orderKey: v.string(),
    data: sealed,
    rev: v.number(),
    updatedAt: v.number(),
  }).index("by_user_order", ["userId", "orderKey"]),

  /**
   * Encrypted images (polaroids, stickers the user uploads). The file in
   * storage is ciphertext; `meta` holds the encrypted mime type/size/etc.
   */
  assets: defineTable({
    userId: v.id("users"),
    storageId: v.id("_storage"),
    meta: sealed,
  }).index("by_user", ["userId"]),
});
