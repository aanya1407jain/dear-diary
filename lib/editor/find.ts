import type { Node as PMNode } from "@tiptap/pm/model";
import { fold } from "@/lib/search/search";

/**
 * Find the nth match of `query` inside one entry of the live editor
 * document and return its ProseMirror range (for selecting it).
 * Mirrors entryText(): blocks are joined with "\n".
 */
export function findInEntry(doc: PMNode, uid: string, query: string, nth: number): { from: number; to: number } | null {
  const q = fold(query.trim());
  if (!q) return null;
  // Collect (char, docPos) pairs for the entry's text.
  const chars: { c: string; pos: number }[] = [];
  let inEntry = false;
  let first = true;
  doc.forEach((block, offset) => {
    if (block.type.name === "dateline") {
      inEntry = block.attrs.uid === uid;
      first = true;
      return;
    }
    if (!inEntry) return;
    if (!first) chars.push({ c: "\n", pos: offset });
    first = false;
    block.descendants((n, pos) => {
      if (!n.isText || !n.text) return;
      const base = offset + 1 + pos;
      for (let i = 0; i < n.text.length; i++) {
        for (const f of fold(n.text[i])) chars.push({ c: f, pos: base + i });
      }
    });
  });
  const folded = chars.map((x) => x.c).join("");
  let from = 0;
  for (let k = 0; ; k++) {
    const i = folded.indexOf(q, from);
    if (i < 0) return null;
    if (k === nth) return { from: chars[i].pos, to: chars[i + q.length - 1].pos + 1 };
    from = i + q.length;
  }
}
