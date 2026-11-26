import type { JSONContent } from "@tiptap/core";
import type { Entry } from "@/lib/sync/useEntrySync";
import type { BlockJSON } from "@/lib/sync/merge";
import { todayIso } from "./extensions";

/** Entries → one editor document: [dateline, blocks…, dateline, blocks…]. */
export function docFromEntries(entries: Entry[]): JSONContent {
  const content: JSONContent[] = [];
  for (const e of entries) {
    content.push({ type: "dateline", attrs: { uid: e.uid, date: e.date, mood: e.mood ?? null } });
    content.push(...((e.blocks.length ? e.blocks : [{ type: "paragraph" }]) as JSONContent[]));
  }
  return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] };
}

/** Editor document → entries, split at each date line. */
export function entriesFromDoc(doc: JSONContent): Entry[] {
  const out: Entry[] = [];
  for (const node of doc.content ?? []) {
    if (node.type === "dateline") {
      const mood = node.attrs?.mood ? String(node.attrs.mood) : undefined;
      out.push({ uid: String(node.attrs?.uid), date: String(node.attrs?.date), blocks: [], ...(mood ? { mood } : {}) });
    } else if (out.length) {
      out[out.length - 1].blocks.push(node as BlockJSON);
    }
  }
  // Trim trailing empty paragraphs so "pressed enter a few times" isn't a change.
  for (const e of out) {
    while (e.blocks.length > 1) {
      const last = e.blocks[e.blocks.length - 1];
      if (last.type === "paragraph" && !last.content?.length) e.blocks.pop();
      else break;
    }
  }
  return out;
}

/** Make sure today has an entry at the end, ready to write in. */
export function withToday(entries: Entry[]): Entry[] {
  const today = todayIso();
  if (entries.length && entries[entries.length - 1].date === today) return entries;
  return [...entries, { uid: crypto.randomUUID(), date: today, blocks: [{ type: "paragraph" }] }];
}
