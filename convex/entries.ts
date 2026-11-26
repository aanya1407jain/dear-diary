import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { sealed } from "./schema";
import { getOwned, requireUserId } from "./lib/owner";

/** All entries of one diary, in order. The client decrypts them. */
export const listByDiary = query({
  args: { diaryId: v.id("diaries") },
  handler: async (ctx, { diaryId }) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "diaries", diaryId, userId);
    const rows = await ctx.db
      .query("entries")
      .withIndex("by_diary_order", (q) => q.eq("diaryId", diaryId))
      .collect();
    return rows.map(({ _id, orderKey, data, rev }) => ({ _id, orderKey, data, rev }));
  },
});

export const create = mutation({
  args: { diaryId: v.id("diaries"), orderKey: v.string(), data: sealed },
  handler: async (ctx, { diaryId, orderKey, data }) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "diaries", diaryId, userId);
    const id = await ctx.db.insert("entries", {
      userId,
      diaryId,
      orderKey,
      data,
      rev: 1,
      updatedAt: Date.now(),
    });
    return { id, rev: 1 };
  },
});

/**
 * Save an entry. `baseRev` is the revision this device last saw. If another
 * device saved in between, nothing is overwritten: we hand back the server
 * copy and the client merges.
 */
export const save = mutation({
  args: { id: v.id("entries"), baseRev: v.number(), data: sealed },
  handler: async (ctx, { id, baseRev, data }) => {
    const userId = await requireUserId(ctx);
    const doc = await getOwned(ctx, "entries", id, userId);
    if (doc.rev !== baseRev) {
      return { status: "conflict" as const, rev: doc.rev, data: doc.data };
    }
    const rev = doc.rev + 1;
    await ctx.db.patch("entries", id, { data, rev, updatedAt: Date.now() });
    return { status: "ok" as const, rev };
  },
});

/** Tear out / burn (phase 7): permanent delete. */
export const remove = mutation({
  args: { id: v.id("entries") },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "entries", id, userId);
    await ctx.db.delete("entries", id);
    return null;
  },
});
