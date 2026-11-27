"use client";

import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Sealed } from "@/lib/crypto/aead";

/**
 * On-device storage for the diary text. Everything here is ciphertext:
 * someone who copies the browser profile gets nothing readable.
 *
 * - cache:  the last copy of each diary's entry rows, so the diary opens
 *           instantly (and offline) before the server answers.
 * - outbox: saves that haven't reached the server yet. Survives reloads,
 *           going offline, and the app being closed mid-sentence.
 */

export type CachedRow = { _id: string; orderKey: string; data: Sealed; rev: number };

export type OutboxItem = {
  uid: string;
  diaryId: string;
  orderKey: string;
  data: Sealed;
  queuedAt: number;
};

interface DataDB extends DBSchema {
  cache: { key: string; value: { diaryId: string; rows: CachedRow[]; at: number } };
  outbox: { key: string; value: OutboxItem; indexes: { by_diary: string } };
}

let dbp: Promise<IDBPDatabase<DataDB>> | null = null;
function db() {
  dbp ??= openDB<DataDB>("dear-diary-data", 1, {
    upgrade(d) {
      d.createObjectStore("cache", { keyPath: "diaryId" });
      const o = d.createObjectStore("outbox", { keyPath: "uid" });
      o.createIndex("by_diary", "diaryId");
    },
  });
  return dbp;
}

export async function readCache(diaryId: string): Promise<CachedRow[] | null> {
  return (await (await db()).get("cache", diaryId))?.rows ?? null;
}

export async function writeCache(diaryId: string, rows: CachedRow[]) {
  await (await db()).put("cache", { diaryId, rows, at: Date.now() });
}

export async function outboxFor(diaryId: string): Promise<OutboxItem[]> {
  const items = await (await db()).getAllFromIndex("outbox", "by_diary", diaryId);
  return items.sort((a, b) => a.queuedAt - b.queuedAt);
}

export async function putOutbox(item: OutboxItem) {
  await (await db()).put("outbox", item);
}

/** Remove only if it's still the same queued version (a newer save may have replaced it). */
export async function dropOutbox(uid: string, queuedAt: number) {
  const d = await db();
  const tx = d.transaction("outbox", "readwrite");
  const cur = await tx.store.get(uid);
  if (cur && cur.queuedAt === queuedAt) await tx.store.delete(uid);
  await tx.done;
}

export async function clearAllLocalData() {
  const d = await db();
  await d.clear("cache");
  await d.clear("outbox");
}

/** Forget every queued save for one entry (it's being torn out). */
export async function dropAllOutbox(uid: string) {
  await (await db()).delete("outbox", uid);
}

/** How many saves are still waiting to reach the cloud (0 = everything is synced). */
export async function pendingSaves(): Promise<number> {
  return (await db()).count("outbox");
}
