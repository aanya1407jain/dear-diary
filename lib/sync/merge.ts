/**
 * Conflict handling for one entry (two devices edited the same day while
 * apart). We never throw words away: keep everything the other device saved,
 * then add any paragraphs only this device has, under a small note.
 */

export type BlockJSON = { type: string; attrs?: Record<string, unknown>; content?: unknown[]; marks?: unknown[]; text?: string };

export const MERGE_NOTE = "✎ also written on another device:";

const key = (b: BlockJSON) => JSON.stringify(b);
const isEmpty = (b: BlockJSON) => b.type === "paragraph" && (!b.content || b.content.length === 0);

export function mergeBlocks(server: BlockJSON[], local: BlockJSON[]): { blocks: BlockJSON[]; changed: boolean } {
  const s = server.filter((b) => !isEmpty(b));
  const l = local.filter((b) => !isEmpty(b));
  if (key({ type: "x", content: s }) === key({ type: "x", content: l })) return { blocks: server, changed: false };

  const seen = new Set(s.map(key));
  const onlyLocal = l.filter((b) => !seen.has(key(b)));
  if (onlyLocal.length === 0) return { blocks: server, changed: false };

  return {
    blocks: [
      ...server,
      { type: "paragraph", content: [{ type: "text", text: MERGE_NOTE, marks: [{ type: "highlight" }] }] },
      ...onlyLocal,
    ],
    changed: true,
  };
}
