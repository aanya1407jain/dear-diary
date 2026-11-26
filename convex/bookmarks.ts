import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { sealed } from "./schema";
import { getOwned, requireUserId } from "./lib/owner";

/**
 * One encrypted row per diary holding the ribbon position and the sticky
 * tabs (names, colours, pages). The server sees none of it.
 */
export const get = query({
  args: { diaryId: v.id("diaries") },
  handler: async (ctx, { diaryId }) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "diaries", diaryId, userId);
    const row = await ctx.db
      .query("bookmarks")
      .withIndex("by_diary", (q) => q.eq("diaryId", diaryId))
      .first();
    return row ? { data: row.data, rev: row.rev } : null;
  },
});

export const save = mutation({
  args: { diaryId: v.id("diaries"), baseRev: v.number(), data: sealed },
  handler: async (ctx, { diaryId, baseRev, data }) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "diaries", diaryId, userId);
    const row = await ctx.db
      .query("bookmarks")
      .withIndex("by_diary", (q) => q.eq("diaryId", diaryId))
      .first();
    if (!row) {
      if (baseRev !== 0) return { status: "conflict" as const };
      await ctx.db.insert("bookmarks", { userId, diaryId, data, rev: 1, updatedAt: Date.now() });
      return { status: "ok" as const, rev: 1 };
    }
    if (row.rev !== baseRev) return { status: "conflict" as const };
    await ctx.db.patch("bookmarks", row._id, { data, rev: row.rev + 1, updatedAt: Date.now() });
    return { status: "ok" as const, rev: row.rev + 1 };
  },
});
