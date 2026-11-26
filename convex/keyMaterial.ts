import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { sealed } from "./schema";
import { requireUserId } from "./lib/owner";

/**
 * Wrapped diary keys. The server stores them but can't open them: that needs
 * the passphrase or the recovery phrase, which never leave the device.
 */

const kdf = v.object({
  alg: v.literal("argon2id13"),
  opsLimit: v.number(),
  memLimit: v.number(),
  salt: v.bytes(),
});

type SealedValue = { v: number; n: ArrayBuffer; c: ArrayBuffer };

function check(k: { opsLimit: number; memLimit: number; salt: ArrayBuffer }, blobs: SealedValue[]) {
  // Refuse weak params (protects against a buggy or tampered client).
  if (k.salt.byteLength !== 16 || k.opsLimit < 2 || k.memLimit < 32 * 1024 * 1024 || k.memLimit > 1024 ** 3) {
    throw new ConvexError("BAD_KDF_PARAMS");
  }
  for (const b of blobs) {
    // 32-byte key + 16-byte tag, 24-byte nonce.
    if (b.n.byteLength !== 24 || b.c.byteLength !== 48) throw new ConvexError("BAD_WRAPPED_KEY");
  }
}

async function sha256(bytes: ArrayBuffer) {
  return crypto.subtle.digest("SHA-256", bytes);
}

function equalBytes(a: ArrayBuffer, b: ArrayBuffer) {
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

async function mine(ctx: Parameters<typeof requireUserId>[0]) {
  const userId = await requireUserId(ctx);
  const doc = await ctx.db
    .query("keyMaterial")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
  return { userId, doc };
}

export const get = query({
  args: {},
  handler: async (ctx) => {
    const { doc } = await mine(ctx);
    if (!doc) return null;
    return {
      kdf: doc.kdf,
      wrappedMasterKey: doc.wrappedMasterKey,
      wrappedRecoveryKey: doc.wrappedRecoveryKey,
      updatedAt: doc.updatedAt,
    };
  },
});

/** First-time setup. Can only happen once per account. */
export const create = mutation({
  args: { kdf, wrappedMasterKey: sealed, wrappedRecoveryKey: sealed, proof: v.bytes() },
  handler: async (ctx, { proof, ...args }) => {
    const { userId, doc } = await mine(ctx);
    if (doc) throw new ConvexError("ALREADY_SET_UP");
    check(args.kdf, [args.wrappedMasterKey, args.wrappedRecoveryKey]);
    if (proof.byteLength !== 32) throw new ConvexError("BAD_PROOF");
    await ctx.db.insert("keyMaterial", {
      userId,
      ...args,
      proofHash: await sha256(proof),
      updatedAt: Date.now(),
    });
    return null;
  },
});

/**
 * New passphrase (change, or after recovery). The client must send the proof
 * derived from the master key, so only someone who already unlocked the
 * diary can do this. The recovery wrap is never replaced here.
 */
export const setPassphrase = mutation({
  args: { kdf, wrappedMasterKey: sealed, proof: v.bytes() },
  handler: async (ctx, { proof, ...args }) => {
    const { doc } = await mine(ctx);
    if (!doc) throw new ConvexError("NOT_SET_UP");
    if (!equalBytes(await sha256(proof), doc.proofHash)) throw new ConvexError("BAD_PROOF");
    check(args.kdf, [args.wrappedMasterKey]);
    await ctx.db.patch("keyMaterial", doc._id, { ...args, updatedAt: Date.now() });
    return null;
  },
});
