"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { openJson, sealJson } from "@/lib/crypto/aead";
import { useVault } from "@/lib/vault/VaultProvider";
import type { DecorEl } from "./types";

type PageDecor = { rev: number; elements: DecorEl[] };
const CTX = "decor";

/** All decorated pages of a diary, decrypted: pageKey → elements. */
export function useDecorations(diaryId: Id<"diaries">) {
  const vault = useVault();
  const rows = useQuery(api.decorations.listByDiary, vault.status === "unlocked" ? { diaryId } : "skip");
  const saveMut = useMutation(api.decorations.save);
  const [pages, setPages] = useState<Record<string, PageDecor>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!rows) return;
    let cancelled = false;
    void (async () => {
      const out: Record<string, PageDecor> = {};
      for (const r of rows) {
        try {
          out[r.pageKey] = { rev: r.rev, elements: await vault.withMasterKey((k) => openJson<DecorEl[]>(k, r.data, CTX)) };
        } catch {
          /* skip unreadable */
        }
      }
      if (!cancelled) {
        setPages(out);
        setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [rows, vault]);

  const save = useCallback(
    async (pageKey: string, elements: DecorEl[]) => {
      const baseRev = pages[pageKey]?.rev ?? 0;
      const data = await vault.withMasterKey((k) => sealJson(k, elements, CTX));
      let res = await saveMut({ diaryId, pageKey, baseRev, data });
      // Saved elsewhere meanwhile (another tab/device): you just edited what you saw, so yours wins.
      if (res.status !== "ok") res = await saveMut({ diaryId, pageKey, baseRev: res.rev, data });
      if (res.status !== "ok") throw new Error("CONFLICT");
      setPages((p) => ({ ...p, [pageKey]: { rev: res.rev, elements } }));
    },
    [pages, vault, saveMut, diaryId],
  );

  return { pages, save, loaded };
}
