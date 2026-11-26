/**
 * paginate(): lay out a diary's blocks onto ruled pages.
 *
 * Everything in the diary sits on the ruling, so every block is a whole
 * number of lines tall. That makes pagination exact integer arithmetic,
 * which the CSS-column layout on screen reproduces line for line
 * (orphans/widows = 1, break-inside: avoid on date lines and headings).
 *
 * The module is pure so it can be unit-tested and reused for things like
 * the Contents page ("Thursday … p. 14") without touching the DOM.
 */

export type Block = {
  /** Height in ruled lines (≥ 1). */
  lines: number;
  /** Never split across pages (date lines, headings). */
  keepTogether?: boolean;
  /** Don't leave this alone at the bottom of a page (date lines, headings). */
  keepWithNext?: boolean;
  /**
   * Always start on a fresh page ("new page" breaks, and each new day when
   * that setting is on). Has no effect if we're already at the top of a page.
   */
  newPage?: boolean;
};

export type Placement = {
  /** Page (0-based, relative to the first writing page) where the block starts. */
  page: number;
  /** Line on that page where it starts (0-based). */
  line: number;
  /** Page where its last line is. */
  endPage: number;
};

export type Layout = { placements: Placement[]; pageCount: number };

export function paginate(blocks: Block[], linesPerPage: number): Layout {
  if (linesPerPage < 1) throw new Error("linesPerPage must be ≥ 1");
  const placements: Placement[] = [];
  let page = 0;
  let line = 0;

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    // A page break is 0 lines tall: it only moves what follows.
    const h = b.lines <= 0 ? 0 : Math.max(1, Math.floor(b.lines));

    if (b.newPage && line > 0) {
      page++;
      line = 0;
    }
    if (h === 0) {
      placements.push({ page, line, endPage: page });
      continue;
    }
    const free = linesPerPage - line;

    // Unbreakable block that doesn't fit: start it on a fresh page
    // (unless it's taller than a page anyway, then it has to split).
    if (b.keepTogether && h > free && h <= linesPerPage && line > 0) {
      page++;
      line = 0;
    }

    // Keep-with-next: if this block would end exactly at the page bottom
    // (or the next block can't start on this page), move it down too.
    if (b.keepWithNext && line > 0 && i + 1 < blocks.length) {
      const freeNow = linesPerPage - line;
      if (h <= freeNow && h + 1 > freeNow) {
        page++;
        line = 0;
      }
    }

    const start = { page, line };
    // Flow the block line by line.
    let remaining = h;
    while (remaining > 0) {
      const room = linesPerPage - line;
      const take = Math.min(room, remaining);
      remaining -= take;
      line += take;
      if (line === linesPerPage && remaining > 0) {
        page++;
        line = 0;
      }
    }
    const endPage = page;
    placements.push({ page: start.page, line: start.line, endPage });
    if (line === linesPerPage) {
      page++;
      line = 0;
    }
  }

  const pageCount = blocks.length === 0 ? 1 : line === 0 ? Math.max(1, page) : page + 1;
  return { placements, pageCount };
}

/** Which page a given line of a block lands on. */
export function pageOfLine(layout: Layout, blockIndex: number, lineInBlock: number, linesPerPage: number): number {
  const p = layout.placements[blockIndex];
  if (!p) return 0;
  return p.page + Math.floor((p.line + lineInBlock) / linesPerPage);
}
