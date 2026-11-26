"use client";

import { createContext, memo, useContext, type CSSProperties, type ReactNode } from "react";
import { useGeometry } from "@/lib/book/geometry";
import type { Edge, PaperKind } from "@/lib/diaries/look";

/** First page index that holds writing (0 = front page, 1 = contents). */
export const FIRST_WRITING_PAGE = 2;

export type PageModel =
  | { kind: "front"; number: number }
  | { kind: "contents"; number: number }
  | { kind: "entry"; number: number };

export type Side = "left" | "right";

/** Paper style for the open diary (kind of ruling + page edge). */
const PaperCtx = createContext<{ paper: PaperKind; edge: Edge }>({ paper: "ruled", edge: "plain" });
export const PaperStyleProvider = PaperCtx.Provider;
const usePaperStyle = () => useContext(PaperCtx);

/** Book shading near the spine so the page looks curved, not flat. */
function gutter(side: Side): CSSProperties {
  return {
    background:
      side === "right"
        ? "linear-gradient(to right, rgba(60,40,20,.28), rgba(60,40,20,.08) 6%, transparent 14%)"
        : "linear-gradient(to left, rgba(60,40,20,.28), rgba(60,40,20,.08) 6%, transparent 14%)",
  };
}

function rulingImage(kind: PaperKind, marginX: number, withMargin: boolean) {
  const margin = withMargin
    ? `linear-gradient(to right, transparent ${marginX}px, var(--margin) ${marginX}px, var(--margin) ${marginX + 1}px, transparent ${marginX + 1}px), `
    : "";
  switch (kind) {
    case "ruled":
      return `${margin}repeating-linear-gradient(to bottom, transparent 0, transparent calc(var(--line-gap) - 1px), var(--rule) calc(var(--line-gap) - 1px), var(--rule) var(--line-gap))`;
    case "grid":
      return `repeating-linear-gradient(to bottom, transparent 0, transparent calc(var(--line-gap) - 1px), var(--rule) calc(var(--line-gap) - 1px), var(--rule) var(--line-gap)),
        repeating-linear-gradient(to right, transparent 0, transparent calc(var(--line-gap) - 1px), var(--rule) calc(var(--line-gap) - 1px), var(--rule) var(--line-gap))`;
    case "dotted":
      return `radial-gradient(circle at calc(var(--line-gap) / 2) calc(var(--line-gap) - 1px), color-mix(in oklab, var(--rule) 100%, black 10%) 1.3px, transparent 1.8px)`;
    case "blank":
      return "none";
  }
}

function Ruling({ top, height }: { top?: number; height?: number }) {
  const g = useGeometry();
  const { paper } = usePaperStyle();
  return (
    <div
      aria-hidden
      className="absolute inset-x-0"
      style={{
        top: top ?? g.contentTop,
        height: height ?? g.contentH,
        backgroundImage: rulingImage(paper, g.marginX, paper === "ruled"),
        backgroundSize: paper === "dotted" ? "var(--line-gap) var(--line-gap)" : undefined,
        backgroundPosition: paper === "grid" || paper === "dotted" ? `${g.contentLeft}px 0` : undefined,
      }}
    />
  );
}

function PageEdge({ side }: { side: Side }) {
  const { edge } = usePaperStyle();
  if (edge === "plain") return null;
  if (edge === "gilded") {
    return (
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow: `inset ${side === "right" ? "-3px" : "3px"} 0 0 #d8b05a, inset 0 3px 0 #d8b05a, inset 0 -3px 0 #d8b05a`,
        }}
      />
    );
  }
  // deckled: soft torn fibres on the outer edge
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-y-0 w-[6px]"
      style={{
        [side === "right" ? "right" : "left"]: 0,
        backgroundImage:
          "radial-gradient(circle at 50% 50%, color-mix(in oklab, var(--paper-shade) 80%, transparent) 1px, transparent 2px)",
        backgroundSize: "6px 9px",
        maskImage: `linear-gradient(to ${side === "right" ? "left" : "right"}, black, transparent)`,
      }}
    />
  );
}

export const PaperPage = memo(function PaperPage({
  page,
  side,
  children,
}: {
  page: PageModel;
  side: Side;
  /** Writing or decorations shown on this page. */
  children?: ReactNode;
}) {
  const g = useGeometry();
  return (
    <div
      className="absolute inset-0 overflow-hidden text-ink"
      style={{
        width: g.W,
        height: g.H,
        backgroundColor: "var(--paper)",
        backgroundImage:
          "var(--grain), radial-gradient(130% 100% at 50% 45%, transparent 62%, color-mix(in oklab, var(--paper-shade) 75%, transparent) 100%)",
      }}
      aria-label={`page ${page.number}`}
      role="group"
    >
      {page.kind === "entry" && <Ruling />}
      {page.kind === "contents" && <Ruling top={g.headerH} height={g.contentTop + g.contentH - g.headerH} />}

      {page.kind === "contents" && (
        <p className="absolute font-heading text-ink/85" style={{ top: g.contentTop - 22, left: g.contentLeft - 4, fontSize: 26 }}>
          contents
        </p>
      )}

      {page.kind === "front" && !children && <FrontPagePlaceholder />}
      {children}

      {/* page number in the outer bottom corner */}
      <span className="absolute font-hand text-[18px] text-ink-soft/80" style={{ bottom: 14, [side === "right" ? "right" : "left"]: 24 }}>
        {page.number}
      </span>

      <PageEdge side={side} />
      <div aria-hidden className="pointer-events-none absolute inset-0" style={gutter(side)} />
    </div>
  );
});

function FrontPagePlaceholder() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-10 text-center">
      <p className="font-heading text-[22px] text-ink/70">this diary belongs to</p>
      <div className="mt-6 h-px w-48 border-b-2 border-dashed border-ink-soft/40" />
    </div>
  );
}

/** The back of a sheet in single-page (phone) mode: plain paper. */
export function PaperBack() {
  const g = useGeometry();
  return (
    <div
      className="absolute inset-0"
      style={{
        width: g.W,
        height: g.H,
        backgroundColor: "color-mix(in oklab, var(--paper) 92%, var(--paper-shade))",
        backgroundImage: "var(--grain)",
      }}
    />
  );
}

/** Inside of the cover: marbled endpaper. */
export function Endpaper({ side = "left" }: { side?: Side }) {
  const g = useGeometry();
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        width: g.W,
        height: g.H,
        backgroundColor: "var(--cover-shade)",
        backgroundImage: `var(--grain),
          radial-gradient(60% 40% at 20% 30%, color-mix(in oklab, var(--cover-accent) 35%, transparent), transparent 70%),
          radial-gradient(50% 35% at 80% 70%, color-mix(in oklab, var(--cover) 70%, white 8%), transparent 70%),
          radial-gradient(40% 30% at 60% 15%, color-mix(in oklab, var(--paper) 25%, transparent), transparent 70%),
          radial-gradient(70% 50% at 30% 85%, color-mix(in oklab, var(--cover-accent) 25%, transparent), transparent 70%)`,
      }}
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            side === "left" ? "linear-gradient(to left, rgba(0,0,0,.35), transparent 10%)" : "linear-gradient(to right, rgba(0,0,0,.35), transparent 10%)",
        }}
      />
    </div>
  );
}

export { CoverFront } from "./covers";
