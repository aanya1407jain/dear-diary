/**
 * Conflict handling for one entry (two devices, or one device with a stale
 * copy, saved the same day). The goal: never lose words, and never repeat
 * them. A paragraph you kept typing in is the *same* paragraph, just newer.
 */

export type BlockJSON = { type: string; attrs?: Record<string, unknown>; content?: unknown[]; marks?: unknown[]; text?: string };

export const MERGE_NOTE = "✎ also written on another device:";

const key = (b: BlockJSON) => JSON.stringify(b);
const isEmpty = (b: BlockJSON) => b.type === "paragraph" && (!b.content || b.content.length === 0);
const same = (a: BlockJSON[], b: BlockJSON[]) => JSON.stringify(a) === JSON.stringify(b);

/** The plain words inside a block. */
export function textOf(b: BlockJSON): string {
  if (typeof b.text === "string") return b.text;
  return (b.content ?? []).map((c) => textOf(c as BlockJSON)).join("");
}

const isNote = (b: BlockJSON) => b.type === "paragraph" && textOf(b) === MERGE_NOTE;

/** One text simply continues the other (or they are equal). */
function continues(a: BlockJSON, b: BlockJSON) {
  if (a.type !== b.type) return false;
  const x = textOf(a).trim();
  const y = textOf(b).trim();
  if (!x || !y) return false;
  return x.length <= y.length ? y.startsWith(x) : x.startsWith(y);
}

/** The same paragraph at two moments: one continues the other, or they share most of their beginning. */
function related(a: BlockJSON, b: BlockJSON) {
  if (continues(a, b)) return true;
  if (a.type !== b.type) return false;
  const x = textOf(a).trim();
  const y = textOf(b).trim();
  const short = Math.min(x.length, y.length);
  let i = 0;
  while (i < short && x[i] === y[i]) i++;
  return i >= 12 && i >= short * 0.6;
}

/** Of two versions of a paragraph keep the one with more in it (ours on a tie). */
const fuller = (theirs: BlockJSON, ours: BlockJSON) => (textOf(theirs).trim().length > textOf(ours).trim().length ? theirs : ours);

/**
 * Both devices kept typing at the end of the same paragraph (`before` is how
 * it read when they last agreed): keep their ending and add ours after it.
 */
function bothContinued(theirs: BlockJSON, before: BlockJSON, mine: BlockJSON): BlockJSON | null {
  if (theirs.type !== mine.type || continues(theirs, mine)) return null; // one is just newer: no joining needed
  const was = textOf(before);
  const t = textOf(theirs);
  const m = textOf(mine);
  if (!was || !t.startsWith(was) || !m.startsWith(was)) return null;
  const ours = m.slice(was.length);
  if (!ours.trim() || t.endsWith(ours)) return theirs;
  return { ...theirs, content: [...(theirs.content ?? []), { type: "text", text: ours }] };
}

/**
 * Merge this device's copy (`local`) into the server's.
 * `base` is the last version both sides agreed on, when we know it: with it we
 * can tell "I edited this paragraph" from "I wrote a new one".
 */
export function mergeBlocks(server: BlockJSON[], local: BlockJSON[], base?: BlockJSON[]): { blocks: BlockJSON[]; changed: boolean } {
  const s = server.filter((b) => !isEmpty(b));
  const l = local.filter((b) => !isEmpty(b));
  if (same(s, l)) return { blocks: server, changed: false };

  const b = base?.filter((x) => !isEmpty(x));
  if (b) {
    if (same(b, s)) return { blocks: local, changed: true }; // the server never moved: ours is simply newer
    if (same(b, l)) return { blocks: server, changed: false }; // we never moved
  }

  const result = [...server];
  const serverKeys = new Set(s.map(key));
  const baseKeys = b ? new Set(b.map(key)) : null;
  const localKeys = new Set(l.map(key));

  // What this device wrote or changed. (Blocks we still have from `base` that
  // the server no longer has were edited or removed over there: theirs wins.)
  const added = l.filter((x) => !serverKeys.has(key(x)) && !baseKeys?.has(key(x)));
  // What this device replaced or removed since `base`.
  const gone = b ? b.filter((x) => !localKeys.has(key(x))) : [];
  const paired = gone.length === added.length;

  const extra: BlockJSON[] = [];
  added.forEach((mine, i) => {
    // 1. An edit of a paragraph the server left alone: swap it in place.
    const before = paired ? gone[i] : undefined;
    let at = before ? result.findIndex((r) => key(r) === key(before)) : -1;
    if (at >= 0) {
      result[at] = mine;
      return;
    }
    // 2. Both sides have a version of this paragraph: keep the fuller one, once.
    at = result.findIndex((r) => related(r, mine));
    if (at >= 0) {
      result[at] = (before && bothContinued(result[at], before, mine)) || fuller(result[at], mine);
      return;
    }
    // 3. Really new words.
    extra.push(mine);
  });

  // Paragraphs this device deleted (and nothing else): delete them there too.
  if (b && added.length === 0 && gone.length > 0) {
    const goneKeys = new Set(gone.map(key));
    for (let i = result.length - 1; i >= 0; i--) if (goneKeys.has(key(result[i]))) result.splice(i, 1);
  }

  if (extra.length) {
    // Without a common base we can't know where they belong: say so once.
    if (!b) result.push({ type: "paragraph", content: [{ type: "text", text: MERGE_NOTE, marks: [{ type: "highlight" }] }] });
    result.push(...extra);
  }

  const changed = !same(
    result.filter((x) => !isEmpty(x)),
    s,
  );
  return { blocks: changed ? result : server, changed };
}

/**
 * Repair entries an older version of the merge left behind: it used to keep
 * both the old and the newer copy of a paragraph, under a "also written on
 * another device" note. Fold those copies back into one and drop the notes.
 */
export function healMerged(blocks: BlockJSON[]): BlockJSON[] {
  if (!blocks.some(isNote)) return blocks;
  const out: BlockJSON[] = [];
  let afterNote = false;
  for (const blk of blocks) {
    if (isNote(blk)) {
      afterNote = true;
      continue;
    }
    if (afterNote && !isEmpty(blk)) {
      const at = out.findIndex((o) => continues(o, blk));
      if (at >= 0) {
        out[at] = fuller(out[at], blk);
        continue;
      }
    }
    out.push(blk);
  }
  return out;
}
