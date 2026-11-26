"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  computeFold,
  cornerOf,
  matrixCss,
  polygonCss,
  targetOf,
  type Corner,
  type Dir,
  type Vec,
} from "@/lib/book/fold";
import { playPageTurn } from "@/lib/sound/sfx";
import { useGeometry } from "@/lib/book/geometry";
import { Endpaper, PaperBack, PaperPage, type PageModel, type Side } from "./pages";
const CORNER = 56; // corner square that grabs the page with a mouse (outside the writing area)
const EDGE = 34; // outer margin strip: tap to turn, or drag
const SWIPE = 24; // touch: horizontal travel before a swipe becomes a page turn
const PEEL = 70; // hover zone around a corner

type Slot = { kind: "page"; index: number } | { kind: "endpaper" } | { kind: "back" } | null;

type Turn = {
  /** Geometry direction (single-page "back" turns run forward geometry in reverse). */
  geom: Dir;
  corner: Corner;
  front: Slot;
  back: Slot;
  /** What's under the turning sheet, on the same side. */
  under: Slot;
  /** The new position if the turn completes. */
  to: number;
  /** true = the sheet starts turned and comes back flat (single-page backwards). */
  reverse: boolean;
  peel?: boolean;
};

export type BookHandle = {
  next: () => void;
  prev: () => void;
  goTo: (pos: number) => void;
  /** Riffle to a far position: jump most of the way, then curl the last few pages fast. */
  flipTo: (pos: number) => void;
};

export type BookProps = {
  pages: PageModel[];
  mode: "spread" | "single";
  /** CSS scale applied by the parent; used to convert pointer coordinates. */
  scale: number;
  pos: number;
  onPosChange: (pos: number) => void;
  reducedMotion?: boolean;
  /** Rendered inside the stage (e.g. the cover while it opens). */
  children?: (spineX: number) => ReactNode;
  disabled?: boolean;
  /** Hide the left half (the book is shut, only the cover shows). */
  hideLeft?: boolean;
  /** Content drawn on a page (e.g. a read-only window into the writing). */
  pageContent?: (index: number) => ReactNode;
  /** Called when a turn (or hover-peel) starts and ends. */
  onTurningChange?: (turning: boolean) => void;
};

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function bandGradient(boxW: number, boxH: number, fold: Vec, v: Vec, stops: [number, string][]) {
  const th = Math.atan2(v.x, -v.y);
  const Lg = Math.abs(boxW * Math.sin(th)) + Math.abs(boxH * Math.cos(th));
  const start = { x: boxW / 2 - (v.x * Lg) / 2, y: boxH / 2 - (v.y * Lg) / 2 };
  const f = (fold.x - start.x) * v.x + (fold.y - start.y) * v.y;
  return `linear-gradient(${((th * 180) / Math.PI).toFixed(2)}deg, ${stops.map(([o, c]) => `${c} ${(f + o).toFixed(1)}px`).join(", ")})`;
}

export const Book = forwardRef<BookHandle, BookProps>(function Book(
  { pages, mode, scale, pos, onPosChange, reducedMotion, children, disabled, hideLeft, pageContent, onTurningChange },
  ref,
) {
  const { W, H } = useGeometry();
  const N = pages.length;
  const spread = mode === "spread";
  const spineX = spread ? W : 0;
  const maxPos = spread ? Math.floor(N / 2) : N - 1;

  const [turn, setTurn] = useState<Turn | null>(null);
  const turnRef = useRef<Turn | null>(null);
  const P = useRef<Vec>({ x: 0, y: 0 });
  const anim = useRef<number | null>(null);
  const drag = useRef<{ start: Vec; P0: Vec; t: number; last: { p: Vec; t: number }[]; moved: boolean } | null>(null);
  /** Touch that might become a swipe (we wait so taps still reach the editor). */
  const maybeSwipe = useRef<{ start: Vec; id: number } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);

  const page = (i: number): Slot => (i >= 0 && i < N ? { kind: "page", index: i } : null);

  // ---------- what a turn from here would look like ----------
  const plan = useCallback(
    (want: "next" | "prev", corner: Corner): Turn | null => {
      if (spread) {
        const s = pos;
        if (want === "next") {
          if (s >= maxPos || 2 * s >= N) return null;
          return {
            geom: "forward",
            corner,
            front: page(2 * s),
            back: page(2 * s + 1) ?? { kind: "endpaper" },
            under: page(2 * s + 2) ?? { kind: "endpaper" },
            to: s + 1,
            reverse: false,
          };
        }
        if (s <= 1) return null; // spread 0 → closing the book is a separate action
        return {
          geom: "backward",
          corner,
          front: page(2 * s - 1),
          back: page(2 * s - 2),
          under: s - 1 === 0 ? { kind: "endpaper" } : page(2 * s - 3),
          to: s - 1,
          reverse: false,
        };
      }
      const i = pos;
      if (want === "next") {
        if (i >= N - 1) return null;
        return { geom: "forward", corner, front: page(i), back: { kind: "back" }, under: page(i + 1), to: i + 1, reverse: false };
      }
      if (i <= 0) return null;
      return { geom: "forward", corner, front: page(i - 1), back: { kind: "back" }, under: page(i), to: i - 1, reverse: true };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spread, pos, maxPos, N],
  );

  // ---------- per-frame geometry, written straight to the DOM ----------
  const apply = useCallback(() => {
    const t = turnRef.current;
    if (!t) return;
    const f = computeFold(W, H, t.geom, t.corner, P.current);
    const front = frontRef.current;
    const back = backRef.current;
    if (front) front.style.clipPath = polygonCss(f.frontClip);
    if (back) {
      back.style.clipPath = polygonCss(f.backClip);
      back.style.transform = matrixCss(f.backMatrix);
    }
    const boxW = 2 * W;
    const toBox = (p: Vec) => ({ x: p.x + W, y: p.y });
    const fold = toBox(f.mid);
    const size = 24 + 80 * Math.sin(Math.PI * Math.min(1, f.progress));
    const shadow = shadowRef.current;
    if (shadow) {
      shadow.style.clipPath = polygonCss(f.revealed.map(toBox));
      shadow.style.background = bandGradient(boxW, H, fold, { x: -f.normal.x, y: -f.normal.y }, [
        [0, "rgba(20,10,0,.42)"],
        [size * 0.35, "rgba(20,10,0,.16)"],
        [size, "rgba(20,10,0,0)"],
      ]);
    }
    const shade = shadeRef.current;
    if (shade) {
      shade.style.clipPath = polygonCss(f.flap.map(toBox));
      shade.style.background = bandGradient(boxW, H, fold, f.normal, [
        [0, "rgba(40,20,0,.22)"],
        [5, "rgba(255,250,235,.30)"],
        [size * 0.6, "rgba(255,250,235,.06)"],
        [size * 1.6, "rgba(40,20,0,.10)"],
        [W * 1.2, "rgba(40,20,0,.02)"],
      ]);
    }
  }, [W, H]);

  const begin = useCallback(
    (t: Turn, startP: Vec) => {
      if (anim.current) cancelAnimationFrame(anim.current);
      if (!turnRef.current) onTurningChange?.(true);
      turnRef.current = t;
      P.current = startP;
      setTurn(t);
    },
    [onTurningChange],
  );

  // After the turn's elements mount, paint the first frame before the browser shows them.
  useLayoutEffect(() => {
    if (turn) apply();
  }, [turn, apply]);

  const finish = useCallback(
    (completed: boolean) => {
      const t = turnRef.current;
      turnRef.current = null;
      drag.current = null;
      setTurn(null);
      if (t && completed && !t.peel) onPosChange(t.to);
      onTurningChange?.(false);
    },
    [onPosChange, onTurningChange],
  );

  /** Move the corner to `to`, then call done. Optional arc lifts the corner mid-way. */
  const animateTo = useCallback(
    (to: Vec, ms: number, done: () => void, arc = 0, ease = easeOut) => {
      if (anim.current) cancelAnimationFrame(anim.current);
      const from = { ...P.current };
      const t0 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / ms);
        const e = ease(k);
        P.current = {
          x: from.x + (to.x - from.x) * e,
          y: from.y + (to.y - from.y) * e - Math.sin(Math.PI * e) * arc,
        };
        apply();
        if (k < 1) anim.current = requestAnimationFrame(step);
        else {
          anim.current = null;
          done();
        }
      };
      anim.current = requestAnimationFrame(step);
    },
    [apply],
  );

  // ---------- programmatic turns (keys, taps, buttons) ----------
  const turnPage = useCallback(
    (want: "next" | "prev", fast = false): boolean => {
      if (disabled || turnRef.current) return false;
      const t = plan(want, "bottom");
      if (!t) {
        // Spread 1 → 0 (back to the front page) can't curl backwards; just go there.
        if (want === "prev" && spread && pos === 1) {
          onPosChange(0);
          return true;
        }
        return false;
      }
      if (reducedMotion) {
        onPosChange(t.to);
        return true;
      }
      const C = cornerOf(W, H, t.geom, t.corner);
      const T = targetOf(W, H, t.geom, t.corner);
      begin(t, t.reverse ? T : C);
      playPageTurn(fast ? 1.7 : 1);
      requestAnimationFrame(() =>
        animateTo(t.reverse ? C : T, fast ? 230 : 620, () => finish(true), H * (fast ? 0.08 : 0.16), fast ? easeOut : easeInOut),
      );
      return true;
    },
    [disabled, plan, spread, pos, reducedMotion, onPosChange, begin, animateTo, finish, W, H],
  );

  // Quick-flip queue for flipTo().
  const riffle = useRef<{ left: number; dir: "next" | "prev" }>({ left: 0, dir: "next" });
  useEffect(() => {
    if (turn || riffle.current.left <= 0) return;
    const r = riffle.current;
    const t = setTimeout(() => {
      r.left--;
      if (!turnPage(r.dir, true)) r.left = 0;
    }, 30);
    return () => clearTimeout(t);
  }, [turn, pos, turnPage]);

  const flipTo = useCallback(
    (target: number) => {
      const to = Math.max(0, Math.min(maxPos, target));
      if (to === pos || turnRef.current) return;
      const dir = to > pos ? "next" : "prev";
      const dist = Math.abs(to - pos);
      const minTurnable = spread ? 1 : 0; // spread 0 → 1 can't curl backwards
      if (reducedMotion || (dir === "prev" && to < minTurnable)) {
        onPosChange(to);
        return;
      }
      const quick = Math.min(dist, 4);
      const start = dir === "next" ? to - quick : to + quick;
      riffle.current = { left: quick, dir };
      if (start !== pos) onPosChange(start);
      else {
        riffle.current.left--;
        turnPage(dir, true);
      }
    },
    [maxPos, pos, spread, reducedMotion, onPosChange, turnPage],
  );

  useImperativeHandle(
    ref,
    () => ({
      next: () => turnPage("next"),
      prev: () => turnPage("prev"),
      goTo: (p: number) => onPosChange(Math.max(0, Math.min(maxPos, p))),
      flipTo,
    }),
    [turnPage, onPosChange, maxPos, flipTo],
  );

  // Arrow keys (ignored while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") turnPage("next");
      if (e.key === "ArrowLeft" || e.key === "PageUp") turnPage("prev");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [turnPage]);

  useEffect(() => () => {
    if (anim.current) cancelAnimationFrame(anim.current);
  }, []);

  // ---------- pointer: drag a corner, swipe, tap an edge, hover-peel ----------
  const toPage = (e: React.PointerEvent): Vec => {
    const r = stageRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale - spineX, y: (e.clientY - r.top) / scale };
  };

  /** Mouse: corners and the outer margin strip grab the page; the writing area is left alone. */
  const mouseZone = (p: Vec): "next" | "prev" | null => {
    const nearY = p.y < CORNER || p.y > H - CORNER;
    const rightX = W;
    const leftX = spread ? -W : 0;
    if (p.x > rightX - EDGE || (nearY && p.x > rightX - CORNER)) return "next";
    if (p.x < leftX + EDGE || (nearY && p.x < leftX + CORNER)) return "prev";
    return null;
  };

  const startDrag = (e: React.PointerEvent, t: Turn, p: Vec, fromPeel: boolean) => {
    if (!fromPeel) {
      const C = cornerOf(W, H, t.geom, t.corner);
      begin(t, t.reverse ? targetOf(W, H, t.geom, t.corner) : C);
    } else {
      turnRef.current = { ...t, peel: false };
      setTurn(turnRef.current);
    }
    if (anim.current) cancelAnimationFrame(anim.current);
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* synthetic events */
    }
    drag.current = { start: p, P0: { ...P.current }, t: performance.now(), last: [{ p, t: performance.now() }], moved: false };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (disabled || e.button !== 0) return;
    const p = toPage(e);
    const cur = turnRef.current;
    if (cur?.peel) return startDrag(e, cur, p, true);
    if (cur) return; // a turn is animating
    if (e.pointerType !== "mouse") {
      maybeSwipe.current = { start: p, id: e.pointerId };
      return;
    }
    const want = mouseZone(p);
    if (!want) return;
    const t = plan(want, p.y < H / 2 ? "top" : "bottom");
    if (t) startDrag(e, t, p, false);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const p = toPage(e);
    const sw = maybeSwipe.current;
    if (sw && !drag.current) {
      const dx = p.x - sw.start.x;
      const dy = p.y - sw.start.y;
      if (Math.abs(dy) > SWIPE * 1.5 && Math.abs(dy) > Math.abs(dx)) maybeSwipe.current = null; // vertical: not ours
      else if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.5) {
        maybeSwipe.current = null;
        const t = plan(dx < 0 ? "next" : "prev", sw.start.y < H / 2 ? "top" : "bottom");
        if (t) {
          startDrag(e, t, sw.start, false);
          window.getSelection()?.removeAllRanges();
        }
      }
    }
    const d = drag.current;
    if (d) {
      const dx = p.x - d.start.x;
      const dy = p.y - d.start.y;
      if (Math.hypot(dx, dy) > 6) d.moved = true;
      P.current = { x: d.P0.x + dx, y: d.P0.y + dy };
      d.last = [...d.last.slice(-4), { p, t: performance.now() }];
      apply();
      return;
    }
    // Hover peel (mouse only).
    if (e.pointerType !== "mouse" || disabled || reducedMotion) return;
    const cur = turnRef.current;
    const near = (c: Vec) => Math.hypot(p.x - c.x, p.y - c.y) < PEEL;
    const candidates: ["next" | "prev", Corner][] = [
      ["next", "bottom"],
      ["next", "top"],
      ["prev", "bottom"],
      ["prev", "top"],
    ];
    const hit = candidates.find(([want, corner]) => {
      const t = plan(want, corner);
      return t && !t.reverse && near(cornerOf(W, H, t.geom, corner));
    });
    if (hit && !cur) {
      const t = { ...plan(hit[0], hit[1])!, peel: true };
      const C = cornerOf(W, H, t.geom, t.corner);
      begin(t, C);
      const sx = t.geom === "forward" ? -1 : 1;
      const sy = t.corner === "bottom" ? -1 : 1;
      requestAnimationFrame(() => animateTo({ x: C.x + sx * 38, y: C.y + sy * 30 }, 260, () => {}));
    } else if (!hit && cur?.peel && !anim.current) {
      animateTo(cornerOf(W, H, cur.geom, cur.corner), 200, () => finish(false));
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    maybeSwipe.current = null;
    const d = drag.current;
    const t = turnRef.current;
    if (!d || !t) return;
    drag.current = null;
    const C = cornerOf(W, H, t.geom, t.corner);
    const T = targetOf(W, H, t.geom, t.corner);

    // A tap on the edge: turn the page for you.
    if (!d.moved && performance.now() - d.t < 350) {
      playPageTurn(1);
      animateTo(t.reverse ? C : T, 560, () => finish(true), H * 0.14, easeInOut);
      return;
    }

    const f = computeFold(W, H, t.geom, t.corner, P.current);
    const a = d.last[0];
    const b = d.last[d.last.length - 1];
    const vx = (b.p.x - a.p.x) / Math.max(1, b.t - a.t); // px per ms
    const towardT = (T.x - C.x) * vx > 0 ? Math.abs(vx) : -Math.abs(vx);
    const commit = t.reverse ? f.progress < 0.7 || towardT < -0.35 : f.progress > 0.3 || towardT > 0.35;
    const goal = commit !== t.reverse ? T : C;
    const dist = Math.hypot(goal.x - P.current.x, goal.y - P.current.y);
    if (commit) playPageTurn(1.2);
    animateTo(goal, Math.min(520, Math.max(160, (dist / W) * 380)), () => finish(commit));
    e.preventDefault();
  };

  // ---------- render ----------
  const renderSlot = (slot: Slot, side: Side) => {
    if (!slot) return null;
    if (slot.kind === "endpaper") return <Endpaper side={side} />;
    if (slot.kind === "back") return <PaperBack />;
    return (
      <PaperPage page={pages[slot.index]} side={side}>
        {pageContent?.(slot.index)}
      </PaperPage>
    );
  };

  // Static pages (what you see when nothing is turning).
  let staticLeft: Slot = null;
  let staticRight: Slot = null;
  if (spread) {
    staticLeft = pos === 0 ? { kind: "endpaper" } : page(2 * pos - 1);
    staticRight = page(2 * pos) ?? { kind: "endpaper" };
    if (turn && !turn.peel && turn.geom === "forward") staticRight = turn.under;
    if (turn && !turn.peel && turn.geom === "backward") staticLeft = turn.under;
    if (turn?.peel) {
      if (turn.geom === "forward") staticRight = turn.under;
      else staticLeft = turn.under;
    }
  } else {
    staticRight = turn ? turn.under : page(pos);
  }

  const frontSide: Side = turn?.geom === "backward" ? "left" : "right";
  const backSide: Side = turn?.geom === "backward" ? "right" : "left";
  const remainingRight = spread ? Math.max(0, N - 2 * pos) / Math.max(1, N) : Math.max(0, N - pos) / Math.max(1, N);
  const remainingLeft = spread ? Math.min(1, (2 * pos) / Math.max(1, N)) : 0;

  return (
    <div
      ref={stageRef}
      className="relative touch-none select-none"
      style={{ width: spread ? 2 * W : W, height: H }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={(e) => {
        if (!drag.current) onPointerMove(e);
      }}
    >
      {/* page-block thickness */}
      <PageStack side="right" left={spineX} amount={remainingRight} />
      {spread && !hideLeft && <PageStack side="left" left={0} amount={remainingLeft} />}

      {spread && !hideLeft && <div className="absolute top-0" style={{ left: 0, width: W, height: H }}>{renderSlot(staticLeft, "left")}</div>}
      <div className="absolute top-0" style={{ left: spineX, width: W, height: H }}>
        {renderSlot(staticRight, "right")}
      </div>

      {turn && (
        <>
          <div ref={shadowRef} aria-hidden className="pointer-events-none absolute top-0" style={{ left: spineX - W, width: 2 * W, height: H }} />
          <div
            ref={frontRef}
            className="absolute top-0"
            style={{ left: spineX + (turn.geom === "backward" ? -W : 0), width: W, height: H, willChange: "clip-path" }}
          >
            {renderSlot(turn.front, frontSide)}
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute top-0"
            style={{ left: spineX, width: 0, height: 0, filter: mode === "spread" ? "drop-shadow(0 6px 14px rgba(20,10,0,.28))" : undefined }}
          >
            <div
              ref={backRef}
              className="absolute left-0 top-0"
              style={{ width: W, height: H, transformOrigin: "0 0", willChange: "transform, clip-path" }}
            >
              {renderSlot(turn.back, backSide)}
            </div>
          </div>
          <div ref={shadeRef} aria-hidden className="pointer-events-none absolute top-0" style={{ left: spineX - W, width: 2 * W, height: H }} />
        </>
      )}

      {spread && !hideLeft && (
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 h-full w-8 -translate-x-1/2"
          style={{ left: spineX, background: "linear-gradient(to right, transparent, rgba(30,15,5,.22) 45%, rgba(30,15,5,.3) 50%, rgba(30,15,5,.22) 55%, transparent)" }}
        />
      )}

      {children?.(spineX)}

      <p className="sr-only" aria-live="polite">
        {spread
          ? `Pages ${2 * pos} and ${2 * pos + 1} of ${N}`
          : `Page ${pos + 1} of ${N}`}
      </p>
    </div>
  );
});

/** Stacked page edges peeking out under the open pages. */
function PageStack({ side, left, amount }: { side: Side; left: number; amount: number }) {
  const { W, H } = useGeometry();
  const depth = Math.round(2 + amount * 7);
  const shadows = Array.from({ length: depth }, (_, i) => {
    const o = i + 1;
    const x = side === "right" ? o : -o;
    const c = i % 2 ? "var(--paper-shade)" : "color-mix(in oklab, var(--paper) 85%, var(--paper-shade))";
    return `${x}px ${o * 0.6}px 0 ${c}`;
  }).join(", ");
  return (
    <div
      aria-hidden
      className="absolute top-0"
      style={{ left, width: W, height: H, boxShadow: `${shadows}, ${side === "right" ? depth + 4 : -depth - 4}px ${depth}px 24px rgba(0,0,0,.45)` }}
    />
  );
}
