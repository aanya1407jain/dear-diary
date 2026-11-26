import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { sealed } from "./schema";
import { getOwned, requireUserId } from "./lib/owner";

/** All pages of one diary, in order. The client decrypts them. */
export const listByDiary = query({
  args: { diaryId: v.id("diaries") },
  handler: async (ctx, { diaryId }) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "diaries", diaryId, userId);
    return ctx.db
      .query("pages")
      .withIndex("by_diary_order", (q) => q.eq("diaryId", diaryId))
      .collect();
  },
});

export const create = mutation({
  args: { diaryId: v.id("diaries"), orderKey: v.string(), data: sealed },
  handler: async (ctx, { diaryId, orderKey, data }) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "diaries", diaryId, userId);
    return ctx.db.insert("pages", {
      userId,
      diaryId,
      orderKey,
      data,
      rev: 1,
      updatedAt: Date.now(),
    });
  },
});

/**
 * Save a page. `baseRev` is the revision the device last saw; if the server
 * moved on (edited on another device), we return the server copy instead of
 * overwriting it, and the client resolves the conflict for that page.
 */
export const save = mutation({
  args: {
    id: v.id("pages"),
    baseRev: v.number(),
    data: sealed,
    orderKey: v.optional(v.string()),
  },
  handler: async (ctx, { id, baseRev, data, orderKey }) => {
    const userId = await requireUserId(ctx);
    const doc = await getOwned(ctx, "pages", id, userId);
    if (doc.rev !== baseRev) return { status: "conflict" as const, server: doc };
    const rev = doc.rev + 1;
    await ctx.db.patch("pages", id, {
      data,
      rev,
      updatedAt: Date.now(),
      ...(orderKey !== undefined ? { orderKey } : {}),
    });
    return { status: "ok" as const, rev };
  },
});

/** Tear out / burn: permanent delete. */
export const remove = mutation({
  args: { id: v.id("pages") },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "pages", id, userId);
    await ctx.db.delete("pages", id);
    return null;
  },
});
