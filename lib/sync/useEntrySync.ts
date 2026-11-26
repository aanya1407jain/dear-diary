"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { generateKeyBetween } from "fractional-indexing";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { openJson, sealJsonSync, type Sealed } from "@/lib/crypto/aead";
import { useVault } from "@/lib/vault/VaultProvider";
import { mergeBlocks, type BlockJSON } from "./merge";
import { dropAllOutbox, dropOutbox, outboxFor, putOutbox, readCache, writeCache, type CachedRow } from "./store";

/** One day of writing. Encrypted as a whole; the server sees none of it. */
export type Entry = { uid: string; date: string; blocks: BlockJSON[]; mood?: string };

export type SaveStatus = "idle" | "saving" | "saved" | "offline" | "error";

type Known = {
  rowId?: Id<"entries">;
  rev: number;
  orderKey: string;
  /** Plaintext JSON of the latest version we have (local or server). */
  json: string;
  entry: Entry;
};

const CTX = "entry";
const payloadJson = (e: Entry) => JSON.stringify({ date: e.date, blocks: e.blocks, mood: e.mood ?? null });
const hasWords = (e: Entry) => JSON.stringify(e.blocks).includes('"text"');

/**
 * Keeps a diary's entries in sync:
 *   editor ──save()──▶ encrypt ─▶ IndexedDB outbox ─▶ Convex (when online)
 *   Convex ──query──▶ IndexedDB cache ─▶ decrypt ─▶ editor (remote edits)
 * Conflicts are detected per entry (revision numbers) and merged without
 * losing anyone's words.
 */
export function useEntrySync(diaryId: Id<"diaries"> | undefined) {
  const vault = useVault();
  const rows = useQuery(api.entries.listByDiary, diaryId && vault.status === "unlocked" ? { diaryId } : "skip");
  const create = useMutation(api.entries.create);
  const saveMut = useMutation(api.entries.save);
  const removeMut = useMutation(api.entries.remove);

  const known = useRef(new Map<string, Known>());
  const pending = useRef(new Set<string>());
  const flushing = useRef(false);
  const again = useRef(false);
  const listeners = useRef(new Set<(entries: Entry[]) => void>());
  const [initial, setInitial] = useState<Entry[] | null>(null);
  const [status, setStatus] = useState<SaveStatus>("idle");

  const ordered = useCallback(
    () => [...known.current.values()].sort((a, b) => (a.orderKey < b.orderKey ? -1 : a.orderKey > b.orderKey ? 1 : 0)).map((k) => k.entry),
    [],
  );

  const decrypt = useCallback(
    async (data: Sealed) => vault.withMasterKey((k) => openJson<Entry>(k, data, CTX)),
    [vault],
  );

  const notify = useCallback(() => {
    const list = ordered();
    listeners.current.forEach((fn) => fn(list));
  }, [ordered]);

  /** Fold server/cached rows into what we know. Returns true if a non-pending entry changed. */
  const absorbRows = useCallback(
    async (list: CachedRow[]) => {
      let remoteChange = false;
      for (const r of list) {
        let e: Entry;
        try {
          e = await decrypt(r.data);
        } catch {
          continue; // unreadable: skip
        }
        const cur = known.current.get(e.uid);
        if (cur && cur.rev >= r.rev && cur.rowId) continue;
        const json = payloadJson(e);
        if (pending.current.has(e.uid)) {
          // Our newer local version wins locally; just learn the row id.
          if (cur && !cur.rowId) {
            cur.rowId = r._id as Id<"entries">;
            cur.rev = r.rev; // our queued save will be checked against this
          }
          continue;
        }
        if (!cur || cur.json !== json) remoteChange = true;
        known.current.set(e.uid, { rowId: r._id as Id<"entries">, rev: r.rev, orderKey: r.orderKey, json, entry: e });
      }
      return remoteChange;
    },
    [decrypt],
  );

  const absorbOutbox = useCallback(async () => {
    if (!diaryId) return;
    for (const item of await outboxFor(diaryId)) {
      try {
        const e = await decrypt(item.data);
        const cur = known.current.get(e.uid);
        pending.current.add(e.uid);
        known.current.set(e.uid, {
          rowId: cur?.rowId,
          rev: cur?.rev ?? 0,
          orderKey: item.orderKey,
          json: payloadJson(e),
          entry: e,
        });
      } catch {
        /* skip */
      }
    }
  }, [diaryId, decrypt]);

  // ---------- push the outbox to the server ----------
  const flush = useCallback(async () => {
    if (!diaryId) return;
    if (flushing.current) {
      again.current = true;
      return;
    }
    flushing.current = true;
    setStatus(navigator.onLine ? "saving" : "offline");
    try {
      do {
        again.current = false;
        // Queued items are already encrypted, so they upload even after the
        // diary locks. Only a conflict needs the key (to merge); if it's locked
        // then, the item simply waits in the outbox for next time.
        for (const item of await outboxFor(diaryId)) {
          const k = known.current.get(item.uid);
          if (!k?.rowId) {
            const res = await create({ diaryId, orderKey: item.orderKey, data: item.data });
            const cur = known.current.get(item.uid);
            if (cur) {
              cur.rowId = res.id;
              cur.rev = res.rev;
            }
          } else {
            const res = await saveMut({ id: k.rowId, baseRev: k.rev, data: item.data });
            if (res.status === "ok") {
              k.rev = res.rev;
            } else {
              // Someone else saved first: merge, never overwrite.
              // (If the diary is locked, decrypt throws: the item stays queued
              // and is merged after the next unlock.)
              const server = await decrypt(res.data);
              const e = await decrypt(item.data);
              const merged = mergeBlocks(server.blocks, e.blocks);
              const result: Entry = { ...server, blocks: merged.blocks };
              if (merged.changed) {
                const data = vault.withMasterKeySync((key) => sealJsonSync(key, result, CTX));
                const again2 = await saveMut({ id: k.rowId, baseRev: res.rev, data });
                k.rev = again2.status === "ok" ? again2.rev : res.rev;
              } else {
                k.rev = res.rev;
              }
              k.json = payloadJson(result);
              k.entry = result;
              pending.current.delete(item.uid);
              await dropOutbox(item.uid, item.queuedAt);
              notify();
              continue;
            }
          }
          await dropOutbox(item.uid, item.queuedAt);
          const still = (await outboxFor(diaryId)).some((o) => o.uid === item.uid);
          if (!still) pending.current.delete(item.uid);
        }
      } while (again.current);
      setStatus("saved");
    } catch {
      setStatus(navigator.onLine ? "error" : "offline");
    } finally {
      flushing.current = false;
    }
  }, [diaryId, decrypt, create, saveMut, vault, notify]);

  // ---------- first load: cache + outbox → editor, instantly ----------
  useEffect(() => {
    if (!diaryId || vault.status !== "unlocked") return;
    let cancelled = false;
    void (async () => {
      const cached = await readCache(diaryId);
      if (cached) await absorbRows(cached);
      await absorbOutbox();
      if (!cancelled && (cached || pending.current.size)) setInitial((cur) => cur ?? ordered());
      void flush();
    })();
    return () => {
      cancelled = true;
    };
  }, [diaryId, vault.status, absorbRows, absorbOutbox, ordered, flush]);

  // ---------- server rows ----------
  useEffect(() => {
    if (!rows || !diaryId) return;
    void (async () => {
      await writeCache(diaryId, rows as CachedRow[]);
      const changed = await absorbRows(rows as CachedRow[]);
      setInitial((cur) => cur ?? ordered());
      if (changed) notify();
    })();
  }, [rows, diaryId, absorbRows, ordered, notify]);

  // Retry when the connection comes back.
  useEffect(() => {
    const on = () => void flush();
    window.addEventListener("online", on);
    const t = setInterval(() => {
      if (pending.current.size) void flush();
    }, 15_000);
    return () => {
      window.removeEventListener("online", on);
      clearInterval(t);
    };
  }, [flush]);

  /** Queue changed entries (encrypted) and push them. Synchronous up to the IndexedDB write. */
  const queue = useCallback(
    (entries: Entry[], key: Uint8Array) => {
      if (!diaryId) return [];
      const writes: Promise<void>[] = [];
      let maxKey: string | null = null;
      for (const k of known.current.values()) if (!maxKey || k.orderKey > maxKey) maxKey = k.orderKey;
      for (const e of entries) {
        const json = payloadJson(e);
        const cur = known.current.get(e.uid);
        if (cur?.json === json) continue;
        if (!cur && !hasWords(e) && !e.mood) continue; // don't save a brand-new empty day
        const orderKey = cur?.orderKey ?? generateKeyBetween(maxKey, null);
        if (!cur) maxKey = orderKey;
        const data = sealJsonSync(key, e, CTX);
        known.current.set(e.uid, { rowId: cur?.rowId, rev: cur?.rev ?? 0, orderKey, json, entry: e });
        pending.current.add(e.uid);
        writes.push(putOutbox({ uid: e.uid, diaryId, orderKey, data, queuedAt: Date.now() + Math.random() }));
      }
      return writes;
    },
    [diaryId],
  );

  const save = useCallback(
    (entries: Entry[]) => {
      if (vault.status !== "unlocked") return;
      const writes = vault.withMasterKeySync((key) => queue(entries, key));
      if (writes.length) void Promise.all(writes).then(() => flush());
    },
    [vault, queue, flush],
  );

  /** For the moment right before locking: encrypt with the key we're handed. */
  const saveWithKey = useCallback(
    (entries: Entry[], key: Uint8Array) => {
      const writes = queue(entries, key);
      const done = Promise.all(writes);
      if (writes.length) void done.then(() => flush());
      return done;
    },
    [queue, flush],
  );

  const subscribe = useCallback((fn: (entries: Entry[]) => void) => {
    listeners.current.add(fn);
    return () => {
      listeners.current.delete(fn);
    };
  }, []);

  /** Tear out / burn: delete an entry everywhere (server, outbox, memory). Permanent. */
  const removeEntry = useCallback(
    async (uid: string) => {
      const k = known.current.get(uid);
      known.current.delete(uid);
      pending.current.delete(uid);
      await dropAllOutbox(uid);
      if (k?.rowId) await removeMut({ id: k.rowId });
    },
    [removeMut],
  );

  return { initial, status, save, saveWithKey, subscribe, removeEntry, hasPending: () => pending.current.size > 0 };
}
