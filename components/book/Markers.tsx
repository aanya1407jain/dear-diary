"use client";

import { useRef } from "react";
import { motion } from "motion/react";
import { useGeometry } from "@/lib/book/geometry";
import type { StickyTab } from "@/lib/diaries/useBookmarks";
import { BookmarkTab, lookOf } from "@/components/bookmarks/BookmarkArt";

type Common = {
  /** Book pages on screen (one in single mode, two in a spread). */
  visiblePages: number[];
  spineX: number;
  single: boolean;
};

/**
 * The ribbon bookmark. Lies across its page when that page is open;
 * otherwise its tail peeks out of the bottom of the book. Drag the tail
 * onto a page to move it there, or tap it to open at the ribbon.
 */
export function RibbonMarker({
  page,
  visiblePages,
  spineX,
  single,
  scale,
  onPlace,
  onOpen,
}: Common & { page: number | null; scale: number; onPlace: (page: number) => void; onOpen: () => void }) {
  const { W, H } = useGeometry();
  const ref = useRef<HTMLDivElement>(null);
  const showing = page !== null && visiblePages.includes(page);
  // When open on its page the ribbon lies in the gutter, beside the spine, so it never covers writing.
  const gutter = (p: number) => (single ? spineX + 16 : p % 2 === 1 ? W - 16 : W + 16);
  const x = showing
    ? gutter(page!)
    : single
      ? spineX + W * 0.68
      : page !== null && page < Math.min(...visiblePages)
        ? W * 0.36
        : W + W * 0.68;

  const drop = (clientX: number, clientY: number) => {
    const stage = ref.current?.closest(".touch-none") as HTMLElement | null;
    if (!stage) return;
    const r = stage.getBoundingClientRect();
    const sx = (clientX - r.left) / scale;
    const sy = (clientY - r.top) / scale;
    if (sy < 0 || sy > H + 60) return;
    const target = single ? visiblePages[0] : sx < W ? visiblePages[0] : visiblePages[visiblePages.length - 1];
    if (target !== undefined && target >= 0) onPlace(target);
  };

  return (
    <div ref={ref} className="pointer-events-none absolute top-0" style={{ left: x - 9, zIndex: 8 }}>
      {showing && (
        <div
          aria-hidden
          className="absolute"
          style={{
            top: -12,
            left: 4,
            width: 10,
            height: H + 12,
            background: "linear-gradient(90deg, color-mix(in oklab, var(--ribbon) 80%, black), var(--ribbon) 30%, color-mix(in oklab, var(--ribbon) 85%, white) 55%, var(--ribbon) 75%, color-mix(in oklab, var(--ribbon) 80%, black))",
            boxShadow: "2px 2px 4px rgba(0,0,0,.25)",
            opacity: 0.85,
          }}
        />
      )}
      <motion.button
        type="button"
        aria-label={page === null ? "Ribbon bookmark: drag it onto a page" : showing ? "Ribbon bookmark (on this page)" : "Open at the ribbon bookmark"}
        className="pointer-events-auto absolute cursor-grab active:cursor-grabbing"
        style={{ left: 0, top: H - 2, width: 18, height: 58, touchAction: "none" }}
        drag
        dragSnapToOrigin
        dragElastic={0.2}
        whileHover={{ y: 3 }}
        onPointerDown={(e) => e.stopPropagation()}
        onDragEnd={(_, info) => drop(info.point.x - window.scrollX, info.point.y - window.scrollY)}
        onClick={() => !showing && page !== null && onOpen()}
      >
        <span
          className="block h-full w-full"
          style={{
            background: "linear-gradient(90deg, color-mix(in oklab, var(--ribbon) 80%, black), var(--ribbon) 30%, color-mix(in oklab, var(--ribbon) 85%, white) 55%, var(--ribbon))",
            clipPath: "polygon(0 0,100% 0,100% 100%,50% 84%,0 100%)",
            filter: "drop-shadow(1px 2px 2px rgba(0,0,0,.3))",
          }}
        />
      </motion.button>
    </div>
  );
}

export type TabMark = Pick<StickyTab, "id" | "name" | "color" | "designId" | "font" | "textColor" | "orientation"> & { page: number };

/**
 * Sticky tabs on the fore-edge. A tab sits on the side its page is on:
 * pages ahead stick out on the right, pages behind on the left.
 */
export function StickyTabs({ tabs, visiblePages, spineX, single, onJump }: Common & { tabs: TabMark[]; onJump: (page: number) => void }) {
  const { W, H } = useGeometry();
  const lo = Math.min(...visiblePages);
  const hi = Math.max(...visiblePages);
  const rightEdge = single ? spineX + W : 2 * W;
  const leftEdge = single ? spineX : 0;
  const slots = Math.max(1, Math.floor((H - 80) / 38));

  return (
    <div className="absolute inset-0" style={{ pointerEvents: "none", zIndex: 7 }}>
      {tabs.map((t, i) => {
        const here = visiblePages.includes(t.page);
        const onRight = t.page > hi || (here && (single || t.page % 2 === 0));
        const top = 48 + (i % slots) * 38;
        const edge = onRight ? rightEdge : leftEdge;
        return (
          <motion.button
            key={t.id}
            type="button"
            onClick={() => onJump(t.page)}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label={`Tab: ${t.name}, page ${t.page + 1}`}
            title={t.name}
            whileHover={{ x: onRight ? 4 : -4 }}
            className="pointer-events-auto absolute overflow-hidden whitespace-nowrap leading-none"
            style={{
              top,
              left: onRight ? edge - 6 : edge - 96 + 6,
              width: 104,
              height: 30,
              paddingLeft: onRight ? 8 : 0,
              paddingRight: onRight ? 0 : 8,
              filter: "drop-shadow(0 2px 2px rgba(0,0,0,.3))",
              borderRadius: onRight ? "0 8px 8px 0" : "8px 0 0 8px",
              boxShadow: here ? "0 1px 2px rgba(0,0,0,.25)" : "0 2px 4px rgba(0,0,0,.3)",
              opacity: here || t.page > hi || t.page < lo ? 1 : 0.9,
              zIndex: here ? 9 : 6,
            }}
          >
            <BookmarkTab look={lookOf(t)} uid={t.id} side={onRight ? "right" : "left"} />
          </motion.button>
        );
      })}
    </div>
  );
}
