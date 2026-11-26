import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { sealed } from "./schema";
import { getOwned, requireUserId } from "./lib/owner";

/**
 * Encrypted images (polaroids). The file in storage is ciphertext made on
 * the device; `meta` (type, size) is encrypted too.
 */

export const uploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUserId(ctx);
    return ctx.storage.generateUploadUrl();
  },
});

export const create = mutation({
  args: { storageId: v.id("_storage"), meta: sealed },
  handler: async (ctx, { storageId, meta }) => {
    const userId = await requireUserId(ctx);
    const file = await ctx.db.system.get("_storage", storageId);
    if (!file) throw new ConvexError("NO_FILE");
    if (file.size > 6_000_000) {
      await ctx.storage.delete(storageId);
      throw new ConvexError("TOO_BIG");
    }
    // A file can only be claimed once.
    const taken = await ctx.db
      .query("assets")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("storageId"), storageId))
      .first();
    if (taken) throw new ConvexError("TAKEN");
    return ctx.db.insert("assets", { userId, storageId, meta });
  },
});

/** Where to download an asset's ciphertext (only for its owner). */
export const get = query({
  args: { id: v.id("assets") },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    const a = await getOwned(ctx, "assets", id, userId);
    return { url: await ctx.storage.getUrl(a.storageId), meta: a.meta };
  },
});

export const remove = mutation({
  args: { id: v.id("assets") },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    const a = await getOwned(ctx, "assets", id, userId);
    await ctx.storage.delete(a.storageId);
    await ctx.db.delete("assets", id);
    return null;
  },
});
