import { describe, expect, it } from "vitest";
import { entryText, fold, searchEntries } from "./search";

const p = (...parts: (string | { text: string; marks?: unknown[] })[]) => ({
  type: "paragraph",
  content: parts.map((x) => (typeof x === "string" ? { type: "text", text: x } : { type: "text", ...x })),
});

const entries = [
  { uid: "a", date: "2026-11-24", blocks: [p("Coffee with Riya at the café."), p("She was late again.")] },
  { uid: "b", date: "2026-11-25", blocks: [p("couldn't sleep. ", { text: "CAFE", marks: [{ type: "highlight" }] }, " thoughts again")] },
];

describe("search", () => {
  it("folds case and accents", () => {
    expect(fold("Café")).toBe("cafe");
  });

  it("joins blocks as lines and ignores marks", () => {
    expect(entryText(entries[1].blocks)).toBe("couldn't sleep. CAFE thoughts again");
    expect(entryText(entries[0].blocks)).toBe("Coffee with Riya at the café.\nShe was late again.");
  });

  it("finds every occurrence, newest day first, accent-insensitive", () => {
    const hits = searchEntries(entries, "cafe");
    expect(hits.map((h) => [h.uid, h.nth, h.match])).toEqual([
      ["b", 0, "CAFE"],
      ["a", 0, "café"],
    ]);
    expect(hits[1].before).toBe("Coffee with Riya at the ");
  });

  it("counts repeats within an entry", () => {
    const hits = searchEntries(entries, "again");
    expect(hits.filter((h) => h.uid === "a").length).toBe(1);
    expect(hits.find((h) => h.uid === "b")?.nth).toBe(0);
  });

  it("ignores queries shorter than 2 characters", () => {
    expect(searchEntries(entries, "a")).toEqual([]);
  });
});
