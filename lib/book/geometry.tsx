"use client";

import { createContext, useContext, type CSSProperties, type ReactNode } from "react";

/**
 * Everything about a page's shape. The diary's size (Pocket / Classic /
 * Journal) and its paper's ruling decide these numbers; the page curl, the
 * paper, the text columns and paginate() all read them from here so they
 * can never disagree.
 */
export type DiarySize = "pocket" | "classic" | "journal";

export type Geometry = {
  size: DiarySize;
  W: number;
  H: number;
  contentTop: number;
  contentLeft: number;
  contentRight: number;
  contentW: number;
  footerH: number;
  headerH: number;
  lineGap: number;
  lines: number;
  contentH: number;
  /** Margin line x (just left of the text). */
  marginX: number;
};

const SIZES: Record<DiarySize, { W: number; H: number; top: number; left: number; right: number; footer: number }> = {
  // logical px at the A-series / B5 ratios
  pocket: { W: 340, H: 482, top: 48, left: 52, right: 24, footer: 40 },
  classic: { W: 440, H: 624, top: 56, left: 66, right: 30, footer: 48 },
  journal: { W: 500, H: 710, top: 60, left: 72, right: 34, footer: 52 },
};

export const SIZE_LABEL: Record<DiarySize, string> = {
  pocket: "Pocket (A6)",
  classic: "Classic (A5)",
  journal: "Journal (B5)",
};

export function makeGeometry(size: DiarySize = "classic", lineGap = 32): Geometry {
  const s = SIZES[size];
  const lines = Math.floor((s.H - s.top - s.footer) / lineGap);
  return {
    size,
    W: s.W,
    H: s.H,
    contentTop: s.top,
    contentLeft: s.left,
    contentRight: s.right,
    contentW: s.W - s.left - s.right,
    footerH: s.footer,
    headerH: s.top + lineGap,
    lineGap,
    lines,
    contentH: lines * lineGap,
    marginX: s.left - 12,
  };
}

/** CSS variables the writing columns (.dd-flow in globals.css) read. */
export function geometryVars(g: Geometry): CSSProperties {
  return {
    "--flow-w": `${g.contentW}px`,
    "--flow-h": `${g.contentH}px`,
    "--flow-gap": `${g.W - g.contentW}px`,
    "--line-gap": `${g.lineGap}px`,
  } as CSSProperties;
}

const Ctx = createContext<Geometry>(makeGeometry());

export function GeometryProvider({ value, children }: { value: Geometry; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useGeometry = () => useContext(Ctx);
