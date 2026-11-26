"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { generateKeyBetween } from "fractional-indexing";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { openJson, sealJson } from "@/lib/crypto/aead";
import { useVault } from "@/lib/vault/VaultProvider";

export type Stamp = "heart" | "moon" | "star" | "flower";
export type LetterBody = { to: string; body: string; sealed: boolean; wax: string; stamp: Stamp; writtenAt: string };
export type Letter = LetterBody & { id: Id<"letters">; rev: number; orderKey: string };

const CTX = "letter";

export function useLetters() {
  const vault = useVault();
  const rows = useQuery(api.letters.list, vault.status === "unlocked" ? {} : "skip");
  const createMut = useMutation(api.letters.create);
  const saveMut = useMutation(api.letters.save);
  const removeMut = useMutation(api.letters.remove);
  const [letters, setLetters] = useState<Letter[] | undefined>(undefined);

  useEffect(() => {
    if (!rows) return;
    let live = true;
    void (async () => {
      const out: Letter[] = [];
      for (const r of rows) {
        try {
          const b = await vault.withMasterKey((k) => openJson<LetterBody>(k, r.data, CTX));
          out.push({ ...b, id: r._id, rev: r.rev, orderKey: r.orderKey });
        } catch {
          /* unreadable */
        }
      }
      if (live) setLetters(out);
    })();
    return () => {
      live = false;
    };
  }, [rows, vault]);

  const create = useCallback(
    async (b: LetterBody) => {
      const last = letters?.length ? letters[letters.length - 1].orderKey : null;
      const data = await vault.withMasterKey((k) => sealJson(k, b, CTX));
      return createMut({ orderKey: generateKeyBetween(last, null), data });
    },
    [letters, vault, createMut],
  );

  const save = useCallback(
    async (l: Letter, patch: Partial<LetterBody>) => {
      const { id, rev, orderKey: _o, ...body } = l;
      void _o;
      const data = await vault.withMasterKey((k) => sealJson(k, { ...body, ...patch }, CTX));
      return saveMut({ id, baseRev: rev, data });
    },
    [vault, saveMut],
  );

  const remove = useCallback((id: Id<"letters">) => removeMut({ id }), [removeMut]);

  return { letters, create, save, remove };
}
