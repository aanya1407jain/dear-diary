import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { sealed } from "./schema";
import { getOwned, requireUserId } from "./lib/owner";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    return ctx.db
      .query("diaries")
      .withIndex("by_user_order", (q) => q.eq("userId", userId))
      .collect();
  },
});

export const create = mutation({
  args: { orderKey: v.string(), data: sealed },
  handler: async (ctx, { orderKey, data }) => {
    const userId = await requireUserId(ctx);
    return ctx.db.insert("diaries", {
      userId,
      orderKey,
      data,
      rev: 1,
      updatedAt: Date.now(),
    });
  },
});

export const update = mutation({
  args: { id: v.id("diaries"), baseRev: v.number(), data: sealed },
  handler: async (ctx, { id, baseRev, data }) => {
    const userId = await requireUserId(ctx);
    const doc = await getOwned(ctx, "diaries", id, userId);
    if (doc.rev !== baseRev) return { status: "conflict" as const, server: doc };
    await ctx.db.patch("diaries", id, { data, rev: doc.rev + 1, updatedAt: Date.now() });
    return { status: "ok" as const, rev: doc.rev + 1 };
  },
});

/**
 * Delete a diary and everything stored under it (entries, decorations,
 * bookmarks). Assets and letters aren't tied to a diary on the server (which
 * photo sits on which page is inside the encrypted decoration blobs), so they
 * are left alone.
 */
export const remove = mutation({
  args: { id: v.id("diaries") },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "diaries", id, userId);
    const entries = await ctx.db
      .query("entries")
      .withIndex("by_diary_order", (q) => q.eq("diaryId", id))
      .collect();
    for (const r of entries) await ctx.db.delete("entries", r._id);
    const decorations = await ctx.db
      .query("decorations")
      .withIndex("by_diary", (q) => q.eq("diaryId", id))
      .collect();
    for (const r of decorations) await ctx.db.delete("decorations", r._id);
    const bookmarks = await ctx.db
      .query("bookmarks")
      .withIndex("by_diary", (q) => q.eq("diaryId", id))
      .collect();
    for (const r of bookmarks) await ctx.db.delete("bookmarks", r._id);
    await ctx.db.delete("diaries", id);
    return null;
  },
});
