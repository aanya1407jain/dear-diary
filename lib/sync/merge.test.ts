import { describe, expect, it } from "vitest";
import { MERGE_NOTE, mergeBlocks, type BlockJSON } from "./merge";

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
