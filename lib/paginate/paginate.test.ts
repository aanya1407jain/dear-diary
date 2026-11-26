import { describe, expect, it } from "vitest";
import { pageOfLine, paginate, type Block } from "./paginate";

const L = 16;
const para = (lines: number): Block => ({ lines });
const date: Block = { lines: 2, keepTogether: true, keepWithNext: true };

describe("paginate", () => {
  it("an empty diary is one page", () => {
    expect(paginate([], L).pageCount).toBe(1);
  });

  it("fills a page exactly, then starts the next", () => {
    const out = paginate([para(16), para(1)], L);
    expect(out.placements[0]).toEqual({ page: 0, line: 0, endPage: 0 });
    expect(out.placements[1]).toEqual({ page: 1, line: 0, endPage: 1 });
    expect(out.pageCount).toBe(2);
  });

  it("splits a long paragraph across pages at line boundaries", () => {
    const out = paginate([para(40)], L);
    expect(out.placements[0]).toEqual({ page: 0, line: 0, endPage: 2 });
    expect(out.pageCount).toBe(3);
    expect(pageOfLine(out, 0, 15, L)).toBe(0);
    expect(pageOfLine(out, 0, 16, L)).toBe(1);
    expect(pageOfLine(out, 0, 39, L)).toBe(2);
  });

  it("never splits a date line", () => {
    const out = paginate([para(15), date, para(3)], L);
    expect(out.placements[1]).toEqual({ page: 1, line: 0, endPage: 1 });
    expect(out.placements[2].page).toBe(1);
  });

  it("doesn't strand a date line at the bottom of a page", () => {
    // 14 lines used, date (2 lines) would end exactly at the bottom → move it.
    const out = paginate([para(14), date, para(3)], L);
    expect(out.placements[1].page).toBe(1);
    expect(out.placements[2]).toEqual({ page: 1, line: 2, endPage: 1 });
  });

  it("is stable: editing an early page only shifts what comes after", () => {
    const blocks = [date, para(5), date, para(30), date, para(10)];
    const before = paginate(blocks, L);
    const edited = [...blocks];
    edited[1] = para(9); // write 4 more lines on day one
    const after = paginate(edited, L);
    expect(after.placements[0]).toEqual(before.placements[0]);
    expect(after.placements[1].page).toBe(before.placements[1].page);
    // Later entries move forward by at most the added lines' worth.
    for (let i = 2; i < blocks.length; i++) {
      expect(after.placements[i].page).toBeGreaterThanOrEqual(before.placements[i].page);
      expect(after.placements[i].page - before.placements[i].page).toBeLessThanOrEqual(1);
    }
  });

  it("deleting text reflows later blocks back", () => {
    const blocks = [para(20), date, para(4)];
    const a = paginate(blocks, L);
    const b = paginate([para(2), date, para(4)], L);
    expect(a.placements[1].page).toBe(1);
    expect(b.placements[1].page).toBe(0);
    expect(b.pageCount).toBe(1);
  });

  it("a block taller than a page still flows (no infinite loop)", () => {
    const out = paginate([{ lines: 40, keepTogether: true }], L);
    expect(out.pageCount).toBe(3);
  });

  it("handles many blocks quickly", () => {
    const blocks: Block[] = [];
    for (let d = 0; d < 365; d++) blocks.push(date, para(1 + (d % 9)), para(2));
    const t = performance.now();
    const out = paginate(blocks, L);
    expect(performance.now() - t).toBeLessThan(20);
    expect(out.pageCount).toBeGreaterThan(100);
  });
});
