import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import { components } from "./_generated/api";
import { getAuthUserId } from "@convex-dev/auth/server";

/**
 * User-creation callbacks for each sign-in method. We store nothing about the
 * person here — no name, no email, no Google profile. The auth components
 * keep the email address they need for login; the diary never needs it.
 */
const createUser = (methodName: string) =>
  internalMutation({
    args: { method: v.object({ name: v.literal(methodName), profile: v.any() }) },
    returns: v.id("users"),
    handler: async (ctx) => ctx.db.insert("users", {}),
  });

export const createUserEmailPassword = createUser("emailPassword");
export const createUserEmailMagicLink = createUser("emailMagicLink");
export const createUserGoogle = createUser("google");

/** Is the caller signed in, and have they set up their diary key yet? */
export const me = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({ userId: v.id("users"), hasDiaryKey: v.boolean() }),
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const km = await ctx.db
      .query("keyMaterial")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    return { userId, hasDiaryKey: km !== null };
  },
});

/**
 * The email address the caller signs in with, so they can check which one
 * they used. Only ever returned to the signed-in owner of the account; it is
 * read from the login component, not copied anywhere near the diary.
 * (null for accounts that sign in without an email address on file.)
 */
export const myEmail = query({
  args: {},
  returns: v.union(v.null(), v.string()),
  handler: async (ctx): Promise<string | null> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    return await ctx.runQuery(components.authEmail.verifiedEmails.getPrimaryEmail, { userId });
  },
});
