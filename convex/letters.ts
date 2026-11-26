import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { sealed } from "./schema";
import { getOwned, requireUserId } from "./lib/owner";

/** Unsent letters: who they're to and what they say are encrypted. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const rows = await ctx.db
      .query("letters")
      .withIndex("by_user_order", (q) => q.eq("userId", userId))
      .collect();
    return rows.map(({ _id, orderKey, data, rev }) => ({ _id, orderKey, data, rev }));
  },
});

export const create = mutation({
  args: { orderKey: v.string(), data: sealed },
  handler: async (ctx, { orderKey, data }) => {
    const userId = await requireUserId(ctx);
    return ctx.db.insert("letters", { userId, orderKey, data, rev: 1, updatedAt: Date.now() });
  },
});

export const save = mutation({
  args: { id: v.id("letters"), baseRev: v.number(), data: sealed },
  handler: async (ctx, { id, baseRev, data }) => {
    const userId = await requireUserId(ctx);
    const doc = await getOwned(ctx, "letters", id, userId);
    if (doc.rev !== baseRev) return { status: "conflict" as const, rev: doc.rev };
    await ctx.db.patch("letters", id, { data, rev: doc.rev + 1, updatedAt: Date.now() });
    return { status: "ok" as const, rev: doc.rev + 1 };
  },
});

/** "Let it go": burnt letters are deleted for good. */
export const remove = mutation({
  args: { id: v.id("letters") },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "letters", id, userId);
    await ctx.db.delete("letters", id);
    return null;
  },
});
