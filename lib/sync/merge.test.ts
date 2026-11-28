import { describe, expect, it } from "vitest";
import { MERGE_NOTE, healMerged, mergeBlocks, type BlockJSON } from "./merge";

const p = (text: string): BlockJSON => ({ type: "paragraph", content: [{ type: "text", text }] });

describe("mergeBlocks", () => {
  it("identical content: nothing to merge", () => {
    const r = mergeBlocks([p("a"), p("b")], [p("a"), p("b")]);
    expect(r.changed).toBe(false);
  });

  it("ignores empty paragraphs when comparing", () => {
    const r = mergeBlocks([p("a")], [p("a"), { type: "paragraph" }]);
    expect(r.changed).toBe(false);
  });

  it("keeps the other device's words and appends what only this device wrote", () => {
    const r = mergeBlocks([p("morning"), p("phone note")], [p("morning"), p("laptop note")]);
    expect(r.changed).toBe(true);
    const texts = r.blocks.map((b) => (b.content?.[0] as { text?: string } | undefined)?.text);
    expect(texts).toEqual(["morning", "phone note", MERGE_NOTE, "laptop note"]);
  });

  it("if this device only has a subset, the server copy wins as-is", () => {
    const r = mergeBlocks([p("a"), p("b"), p("c")], [p("a"), p("b")]);
    expect(r.changed).toBe(false);
    expect(r.blocks).toHaveLength(3);
  });
});

describe("mergeBlocks: one paragraph, two moments", () => {
  it("you kept typing in a paragraph: one copy, the longer one, no note", () => {
    const r = mergeBlocks([p("dear diary, today")], [p("dear diary, today I went out")]);
    expect(r.changed).toBe(true);
    expect(r.blocks).toEqual([p("dear diary, today I went out")]);
  });

  it("the other device is further along: its copy stays, nothing is repeated", () => {
    const r = mergeBlocks([p("dear diary, today I went out")], [p("dear diary, today")]);
    expect(r.changed).toBe(false);
    expect(r.blocks).toEqual([p("dear diary, today I went out")]);
  });

  it("a stale save from this device (server already has our older words) just moves forward", () => {
    const base = [p("one"), p("two")];
    const r = mergeBlocks(base, [p("one"), p("two and more"), p("three")], base);
    expect(r.blocks).toEqual([p("one"), p("two and more"), p("three")]);
  });

  it("both sides wrote: your edit lands in place, their new paragraph stays", () => {
    const base = [p("morning walk"), p("lunch")];
    const server = [p("morning walk"), p("lunch"), p("from the phone")];
    const local = [p("morning walk in the rain"), p("lunch")];
    const r = mergeBlocks(server, local, base);
    expect(r.blocks).toEqual([p("morning walk in the rain"), p("lunch"), p("from the phone")]);
  });

  it("both sides added different paragraphs: both kept once, no note when the base is known", () => {
    const base = [p("a")];
    const r = mergeBlocks([p("a"), p("phone")], [p("a"), p("laptop")], base);
    expect(r.blocks).toEqual([p("a"), p("phone"), p("laptop")]);
  });

  it("both devices kept typing at the end of the same paragraph: both endings kept, start not repeated", () => {
    const base = [p("we went to the lake")];
    const r = mergeBlocks([p("we went to the lake and swam")], [p("we went to the lake with mum")], base);
    expect(r.blocks).toHaveLength(1);
    const text = (r.blocks[0].content as { text: string }[]).map((c) => c.text).join("");
    expect(text).toBe("we went to the lake and swam with mum");
  });

  it("the server only has an older copy of what we have: no joining, ours wins whole", () => {
    const r = mergeBlocks([p("hello wor")], [p("hello world")], [p("hello")]);
    expect(r.blocks).toEqual([p("hello world")]);
  });

  it("merging the same thing twice changes nothing more", () => {
    const base = [p("a")];
    const once = mergeBlocks([p("a"), p("phone")], [p("a"), p("laptop")], base).blocks;
    const twice = mergeBlocks(once, [p("a"), p("laptop")], base);
    expect(twice.changed).toBe(false);
  });
});

describe("healMerged", () => {
  const note = p(MERGE_NOTE);
  it("folds the repeated copies the old merge left behind into one", () => {
    const messy = [p("hello"), note, p("hello wor"), note, p("hello world, how are you")];
    expect(healMerged(messy)).toEqual([p("hello world, how are you")]);
  });
  it("keeps genuinely different paragraphs and only drops the note", () => {
    expect(healMerged([p("phone"), note, p("laptop")])).toEqual([p("phone"), p("laptop")]);
  });
  it("leaves clean entries exactly as they are", () => {
    const clean = [p("a"), p("b")];
    expect(healMerged(clean)).toBe(clean);
  });
});
