/**
 * Search runs only in memory, over text that's already decrypted on this
 * device. Nothing is indexed, stored or sent anywhere.
 */

type JSONNode = { type?: string; text?: string; content?: JSONNode[]; attrs?: Record<string, unknown> };
export type SearchableEntry = { uid: string; date: string; blocks: unknown[] };
export type SearchHit = { uid: string; date: string; nth: number; before: string; match: string; after: string };

/** Lowercase and strip accents (Unicode combining marks), so "cafe" finds "Café". */
export function fold(s: string): string {
  return s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function inlineText(n: JSONNode): string {
  if (n.type === "text") return n.text ?? "";
  if (n.type === "hardBreak") return "";
  return (n.content ?? []).map(inlineText).join("");
}

/** Plain text of an entry: one line per block. */
export function entryText(blocks: unknown[]): string {
  return (blocks as JSONNode[]).map(inlineText).join("\n");
}

/** Fold while keeping a map from folded index → original index (accents removed shift positions). */
function foldWithMap(s: string): { folded: string; map: number[] } {
  let folded = "";
  const map: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const f = fold(s[i]);
    for (const ch of f) {
      folded += ch;
      map.push(i);
    }
  }
  map.push(s.length);
  return { folded, map };
}

export function searchEntries(entries: SearchableEntry[], query: string, limit = 50): SearchHit[] {
  const q = fold(query.trim());
  if (q.length < 2) return [];
  const hits: SearchHit[] = [];
  for (const e of [...entries].reverse()) {
    const text = entryText(e.blocks);
    const { folded, map } = foldWithMap(text);
    let from = 0;
    let nth = 0;
    for (;;) {
      const i = folded.indexOf(q, from);
      if (i < 0) break;
      const s = map[i];
      const end = map[i + q.length] ?? text.length;
      hits.push({
        uid: e.uid,
        date: e.date,
        nth,
        before: text.slice(Math.max(0, s - 40), s).replace(/\s+/g, " "),
        match: text.slice(s, end),
        after: text.slice(end, end + 50).replace(/\s+/g, " "),
      });
      nth++;
      from = i + Math.max(1, q.length);
      if (hits.length >= limit) return hits;
    }
  }
  return hits;
}
