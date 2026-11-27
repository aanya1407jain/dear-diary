"use client";

import { useCallback, useEffect, useState } from "react";
import { useConvex, useMutation, useQuery } from "convex/react";
import { generateKeyBetween } from "fractional-indexing";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { openJson, sealJson } from "@/lib/crypto/aead";
import { useVault } from "@/lib/vault/VaultProvider";
import type { DecorEl } from "@/lib/decor/types";
import { lookFromTheme, type DiaryLook } from "./look";

/** A diary's look + bookkeeping. Stored encrypted; the server sees none of it. */
export type DiarySettings = DiaryLook & {
  createdAt: string;
  lastPos?: number;
};

export type Diary = { id: Id<"diaries">; rev: number; orderKey: string; settings: DiarySettings };

const CTX = "diary";

/** Older records (phase 3) only had { title, theme, size }: fill in the rest from the theme. */
function normalize(raw: Partial<DiarySettings>): DiarySettings {
  const base = lookFromTheme(raw.theme ?? "vintage-leather");
  return { ...base, ...raw, createdAt: raw.createdAt ?? new Date().toISOString() } as DiarySettings;
}

/** The user's diaries, decrypted. `undefined` while loading. */
export function useDiaries() {
  const vault = useVault();
  const rows = useQuery(api.diaries.list, vault.status === "unlocked" ? {} : "skip");
  const [diaries, setDiaries] = useState<Diary[] | undefined>(undefined);

  useEffect(() => {
    if (!rows) return;
    let cancelled = false;
    void (async () => {
      const out: Diary[] = [];
      for (const r of rows) {
        try {
          const settings = await vault.withMasterKey((k) => openJson<Partial<DiarySettings>>(k, r.data, CTX));
          out.push({ id: r._id, rev: r.rev, orderKey: r.orderKey, settings: normalize(settings) });
        } catch {
          // Unreadable row (wrong key / tampered): skip it rather than crash.
        }
      }
      if (!cancelled) setDiaries(out);
    })();
    return () => {
      cancelled = true;
    };
  }, [rows, vault]);

  return diaries;
}

/** Create / update diaries (encrypting the settings first). */
export function useDiaryActions() {
  const vault = useVault();
  const createMut = useMutation(api.diaries.create);
  const updateMut = useMutation(api.diaries.update);
  const removeMut = useMutation(api.diaries.remove);
  const removeAsset = useMutation(api.assets.remove);
  const client = useConvex();

  const create = useCallback(
    async (look: DiaryLook, after: string | null) => {
      const settings: DiarySettings = { ...look, createdAt: new Date().toISOString() };
      const data = await vault.withMasterKey((k) => sealJson(k, settings, CTX));
      return createMut({ orderKey: generateKeyBetween(after, null), data });
    },
    [vault, createMut],
  );

  const update = useCallback(
    async (diary: Diary, patch: Partial<DiarySettings>) => {
      const settings = { ...diary.settings, ...patch };
      const data = await vault.withMasterKey((k) => sealJson(k, settings, CTX));
      return updateMut({ id: diary.id, baseRev: diary.rev, data });
    },
    [vault, updateMut],
  );

  /** Delete a diary with all its pages, decorations and bookmarks. */
  /**
   * Remove a diary and everything in it, including its photos. Which photos
   * belong to it is only known inside the encrypted decorations, so they're
   * read here on the device first.
   */
  const remove = useCallback(
    async (id: Id<"diaries">) => {
      const photoIds = new Set<string>();
      const rows = await client.query(api.decorations.listByDiary, { diaryId: id });
      for (const r of rows) {
        try {
          const els = await vault.withMasterKey((k) => openJson<DecorEl[]>(k, r.data, "decor"));
          for (const el of els) if (el.type === "photo") photoIds.add(el.assetId);
        } catch {
          // Unreadable page: nothing we can safely clean up from it.
        }
      }
      await removeMut({ id });
      // The diary is gone; now its photos. A photo that's already gone is fine.
      await Promise.allSettled([...photoIds].map((a) => removeAsset({ id: a as Id<"assets"> })));
    },
    [client, vault, removeMut, removeAsset],
  );

  return { create, update, remove };
}
