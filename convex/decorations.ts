import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { sealed } from "./schema";
import { getOwned, requireUserId } from "./lib/owner";

export const listByDiary = query({
  args: { diaryId: v.id("diaries") },
  handler: async (ctx, { diaryId }) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "diaries", diaryId, userId);
    const rows = await ctx.db
      .query("decorations")
      .withIndex("by_diary", (q) => q.eq("diaryId", diaryId))
      .collect();
    return rows.map(({ _id, pageKey, data, rev }) => ({ _id, pageKey, data, rev }));
  },
});

/** Create or replace one page's decorations (optimistic: baseRev must match). */
export const save = mutation({
  args: { diaryId: v.id("diaries"), pageKey: v.string(), baseRev: v.number(), data: sealed },
  handler: async (ctx, { diaryId, pageKey, baseRev, data }) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "diaries", diaryId, userId);
    if (!/^(front|page:\d{1,5}|spread:\d{1,5})$/.test(pageKey)) throw new ConvexError("BAD_PAGE");
    if (data.c.byteLength > 900_000) throw new ConvexError("TOO_BIG");
    const cur = await ctx.db
      .query("decorations")
      .withIndex("by_diary_page", (q) => q.eq("diaryId", diaryId).eq("pageKey", pageKey))
      .unique();
    if (!cur) {
      if (baseRev !== 0) return { status: "conflict" as const, rev: 0 };
      await ctx.db.insert("decorations", { userId, diaryId, pageKey, data, rev: 1, updatedAt: Date.now() });
      return { status: "ok" as const, rev: 1 };
    }
    if (cur.rev !== baseRev) return { status: "conflict" as const, rev: cur.rev };
    await ctx.db.patch("decorations", cur._id, { data, rev: cur.rev + 1, updatedAt: Date.now() });
    return { status: "ok" as const, rev: cur.rev + 1 };
  },
});
