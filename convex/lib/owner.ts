import { ConvexError } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Id, TableNames } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

/**
 * Convex's equivalent of Postgres row-level security.
 *
 * Every public function that touches user data must:
 *   1. get the caller with `requireUserId` (throws when signed out), and
 *   2. read rows through `getOwned` / filter indexes by that user id,
 * so one account can never read or change another account's rows.
 *
 * The data is ciphertext anyway, but this keeps even the metadata private.
 */
export async function requireUserId(ctx: QueryCtx): Promise<Id<"users">> {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new ConvexError("NOT_SIGNED_IN");
  return userId;
}

type OwnedTable = {
  [T in TableNames]: "userId" extends keyof import("../_generated/dataModel").Doc<T>
    ? T
    : never;
}[TableNames];

/** Fetch a row by id and return it only if the caller owns it. */
export async function getOwned<T extends OwnedTable>(
  ctx: QueryCtx,
  table: T,
  id: Id<T>,
  userId: Id<"users">,
) {
  const doc = await ctx.db.get(table, id);
  // Same error for "missing" and "someone else's" so ids can't be probed.
  if (doc === null || (doc as unknown as { userId: Id<"users"> }).userId !== userId) {
    throw new ConvexError("NOT_FOUND");
  }
  return doc;
}
