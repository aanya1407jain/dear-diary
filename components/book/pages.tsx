"use client";

import { memo, type CSSProperties } from "react";

/** Logical page size (A5 ratio). The whole book is scaled to fit the screen. */
export const PAGE_W = 440;
export const PAGE_H = 624;
export const HEADER_H = 88; // contents title area
export const FOOTER_H = 48; // page number

/**
 * The writing area. Text lives in CSS columns exactly CONTENT_W wide, one
 * per page, with the line height locked to the ruling (LINE_GAP). Page k's
 * column sits at k * PAGE_W, so the gap between columns is the margins.
 */
export const CONTENT_TOP = 56;
export const CONTENT_LEFT = 66;
export const CONTENT_RIGHT = 30;
export const CONTENT_W = PAGE_W - CONTENT_LEFT - CONTENT_RIGHT;
export const LINE_GAP = 32;
export const LINES_PER_PAGE = 16;
export const CONTENT_H = LINE_GAP * LINES_PER_PAGE;
/** First page index that holds writing (0 = front page, 1 = contents). */
export const FIRST_WRITING_PAGE = 2;

export type PageModel =
  | { kind: "front"; number: number }
  | { kind: "contents"; number: number }
  | { kind: "entry"; number: number };

export type Side = "left" | "right";

/** Book shading near the spine so the page looks curved, not flat. */
function gutter(side: Side): CSSProperties {
  return {
    background:
      side === "right"
        ? "linear-gradient(to right, rgba(60,40,20,.28), rgba(60,40,20,.08) 6%, transparent 14%)"
        : "linear-gradient(to left, rgba(60,40,20,.28), rgba(60,40,20,.08) 6%, transparent 14%)",
  };
}

function Ruling({ top = CONTENT_TOP, height = CONTENT_H }: { top?: number; height?: number }) {
  return (
    <div
      aria-hidden
      className="absolute inset-x-0"
      style={{
        top,
        height,
        backgroundImage: `linear-gradient(to right, transparent 54px, var(--margin) 54px, var(--margin) 55px, transparent 55px),
          repeating-linear-gradient(to bottom, transparent 0, transparent calc(var(--line-gap) - 1px), var(--rule) calc(var(--line-gap) - 1px), var(--rule) var(--line-gap))`,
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
  /** Writing shown on this page (a read-only window into the text flow). */
  children?: React.ReactNode;
}) {
  return (
    <div
      className="absolute inset-0 overflow-hidden text-ink"
      style={{
        width: PAGE_W,
        height: PAGE_H,
        backgroundColor: "var(--paper)",
        backgroundImage: "var(--grain), radial-gradient(130% 100% at 50% 45%, transparent 62%, color-mix(in oklab, var(--paper-shade) 75%, transparent) 100%)",
      }}
      aria-label={`page ${page.number}`}
      role="group"
    >
      {page.kind === "entry" && <Ruling />}
      {page.kind === "contents" && <Ruling top={HEADER_H} height={CONTENT_TOP + CONTENT_H - HEADER_H} />}
      {children}

      {page.kind === "contents" && (
        <p className="absolute font-heading text-[26px] text-ink/85" style={{ top: 34, left: 62 }}>
          contents
        </p>
      )}

      {page.kind === "front" && <FrontPagePlaceholder />}

      {/* page number in the outer bottom corner */}
      <span
        className="absolute font-hand text-[18px] text-ink-soft/80"
        style={{ bottom: 16, [side === "right" ? "right" : "left"]: 26 }}
      >
        {page.number}
      </span>

      <div aria-hidden className="pointer-events-none absolute inset-0" style={gutter(side)} />
    </div>
  );
});

function FrontPagePlaceholder() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-12 text-center">
      <p className="font-heading text-[22px] text-ink/70">this diary belongs to</p>
      <div className="mt-6 h-px w-56 border-b-2 border-dashed border-ink-soft/40" />
      <p className="mt-10 max-w-60 font-hand text-[18px] leading-6 text-ink-soft/70">
        (you&apos;ll decorate this page with stickers &amp; washi soon ✿)
      </p>
    </div>
  );
}

/** The back of a sheet in single-page (phone) mode: plain paper. */
export function PaperBack() {
  return (
    <div
      className="absolute inset-0"
      style={{
        width: PAGE_W,
        height: PAGE_H,
        backgroundColor: "color-mix(in oklab, var(--paper) 92%, var(--paper-shade))",
        backgroundImage: "var(--grain)",
      }}
    />
  );
}

/** Inside of the cover: marbled endpaper. */
export function Endpaper({ side = "left" }: { side?: Side }) {
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        width: PAGE_W,
        height: PAGE_H,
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
            side === "left"
              ? "linear-gradient(to left, rgba(0,0,0,.35), transparent 10%)"
              : "linear-gradient(to right, rgba(0,0,0,.35), transparent 10%)",
        }}
      />
    </div>
  );
}

/** The front cover: leather, stitching, gold-foil title. */
export function CoverFront({ title, owner }: { title: string; owner?: string }) {
  return (
    <div
      className="absolute inset-0 overflow-hidden rounded-r-[14px] rounded-l-[4px]"
      style={{
        width: PAGE_W,
        height: PAGE_H,
        backgroundColor: "var(--cover)",
        backgroundImage: `var(--grain), var(--grain),
          radial-gradient(120% 90% at 35% 30%, color-mix(in oklab, var(--cover) 80%, white 14%), transparent 55%),
          radial-gradient(140% 120% at 70% 90%, var(--cover-shade), transparent 70%)`,
        boxShadow: "inset 0 0 0 1px rgba(0,0,0,.25), inset -8px 0 18px rgba(0,0,0,.25), inset 10px 0 14px rgba(255,255,255,.05)",
      }}
    >
      {/* stitching */}
      <div
        className="absolute rounded-r-[10px] rounded-l-[2px]"
        style={{ inset: 16, border: "2px dashed color-mix(in oklab, var(--cover-accent) 55%, transparent)" }}
      />
      {/* spine crease */}
      <div className="absolute inset-y-0 left-[22px] w-[3px]" style={{ background: "rgba(0,0,0,.22)", boxShadow: "1px 0 0 rgba(255,255,255,.08)" }} />
      {/* embossed label */}
      <div className="absolute left-1/2 top-[34%] -translate-x-1/2 text-center">
        <p
          className="font-display text-[52px] italic leading-none"
          style={{
            backgroundImage: "linear-gradient(135deg, #f7e2a6 0%, var(--cover-accent) 35%, #8a6526 55%, #f2d58d 75%, var(--cover-accent) 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            filter: "drop-shadow(0 1px 0 rgba(0,0,0,.45)) drop-shadow(0 -1px 0 rgba(255,255,255,.12))",
          }}
        >
          {title}
        </p>
        {owner && (
          <p className="mt-4 font-heading text-[17px]" style={{ color: "color-mix(in oklab, var(--cover-accent) 80%, transparent)" }}>
            {owner}
          </p>
        )}
        <div className="mx-auto mt-5 h-px w-28" style={{ background: "color-mix(in oklab, var(--cover-accent) 60%, transparent)" }} />
      </div>
    </div>
  );
}
