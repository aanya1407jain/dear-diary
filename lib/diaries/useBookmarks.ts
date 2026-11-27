"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { openJson, sealJson } from "@/lib/crypto/aead";
import { useVault } from "@/lib/vault/VaultProvider";
import type { BookmarkDesignId, BookmarkFont, BookmarkInk } from "@/lib/bookmarks/designs";

/**
 * A sticky tab. Text reflows when you edit earlier pages, so a tab is
 * anchored to the *entry* it was placed in (plus how many pages into it),
 * not to a fixed page number. `page` is the fallback for pages without one.
 */
export type StickyTab = {
  id: string;
  /** The words on the bookmark (custom message / page label / quote). */
  name: string;
  /** Accent colour (tab colour, satin ribbon colour). */
  color: string;
  entryUid?: string;
  offset: number;
  page: number;
  /** Look: which bookmark design (see lib/bookmarks/designs.ts). Older tabs have none → "satin". */
  designId?: BookmarkDesignId;
  font?: BookmarkFont;
  textColor?: BookmarkInk;
  orientation?: "vertical" | "horizontal";
};
export type Bookmarks = { ribbon: number | null; tabs: StickyTab[] };

const EMPTY: Bookmarks = { ribbon: null, tabs: [] };
const CTX = "bookmarks";

export const TAB_COLORS = ["#f4b6c8", "#ffe59a", "#b8e3c8", "#a9d4f2", "#c9b3f0", "#ffc8a2"];

export function useBookmarks(diaryId: Id<"diaries">) {
  const vault = useVault();
  const row = useQuery(api.bookmarks.get, vault.status === "unlocked" ? { diaryId } : "skip");
  const saveMut = useMutation(api.bookmarks.save);
  const [state, setState] = useState<Bookmarks>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const rev = useRef(0);

  useEffect(() => {
    if (row === undefined) return;
    let live = true;
    void (async () => {
      if (row === null) {
        rev.current = 0;
        if (live) {
          setState(EMPTY);
          setLoaded(true);
        }
        return;
      }
      try {
        const b = await vault.withMasterKey((k) => openJson<Bookmarks>(k, row.data, CTX));
        rev.current = row.rev;
        if (live) {
          setState({ ...EMPTY, ...b });
          setLoaded(true);
        }
      } catch {
        if (live) setLoaded(true);
      }
    })();
    return () => {
      live = false;
    };
  }, [row, vault]);

  const write = useCallback(
    async (next: Bookmarks) => {
      setState(next); // optimistic
      const data = await vault.withMasterKey((k) => sealJson(k, next, CTX));
      const res = await saveMut({ diaryId, baseRev: rev.current, data });
      if (res.status === "ok") rev.current = res.rev;
    },
    [vault, saveMut, diaryId],
  );

  return { bookmarks: state, loaded, write };
}
