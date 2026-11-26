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
