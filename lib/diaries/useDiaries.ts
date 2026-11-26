"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { openJson, sealJson } from "@/lib/crypto/aead";
import { useVault } from "@/lib/vault/VaultProvider";
import type { ThemeId } from "@/themes";

/** Everything about a diary's look. Stored encrypted. */
export type DiarySettings = {
  title: string;
  owner?: string;
  theme: ThemeId;
  size: "pocket" | "classic" | "journal";
  createdAt: string; // ISO date, encrypted with the rest
  lastPos?: number;
};

export type Diary = { id: Id<"diaries">; rev: number; settings: DiarySettings };

const CTX = "diary";

export const DEFAULT_DIARY: Omit<DiarySettings, "createdAt"> = {
  title: "Dear Diary",
  theme: "vintage-leather",
  size: "classic",
};

/** Decrypted list of the user's diaries. Creates a first diary if there's none. */
export function useDiaries() {
  const vault = useVault();
  const rows = useQuery(api.diaries.list, vault.status === "unlocked" ? {} : "skip");
  const create = useMutation(api.diaries.create);
  const [diaries, setDiaries] = useState<Diary[] | undefined>(undefined);
  const creating = useRef(false);

  useEffect(() => {
    if (!rows) return;
    let cancelled = false;
    void (async () => {
      if (rows.length === 0) {
        if (creating.current) return;
        creating.current = true;
        const settings: DiarySettings = { ...DEFAULT_DIARY, createdAt: new Date().toISOString() };
        const data = await vault.withMasterKey((k) => sealJson(k, settings, CTX));
        await create({ orderKey: "a0", data });
        return; // the query re-runs with the new row
      }
      const out: Diary[] = [];
      for (const r of rows) {
        try {
          const settings = await vault.withMasterKey((k) => openJson<DiarySettings>(k, r.data, CTX));
          out.push({ id: r._id, rev: r.rev, settings });
        } catch {
          // Unreadable row (wrong key / tampered): skip it rather than crash.
        }
      }
      if (!cancelled) setDiaries(out);
    })();
    return () => {
      cancelled = true;
    };
  }, [rows, vault, create]);

  return diaries;
}
