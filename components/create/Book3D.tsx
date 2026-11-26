"use client";

import { useEffect, useRef } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { ClosureView } from "@/components/book/closures";
import { CoverFront } from "@/components/book/covers";
import { GeometryProvider } from "@/lib/book/geometry";
import type { ResolvedLook } from "@/lib/diaries/look";

const DEPTH = 46; // page block thickness (logical px)

/**
 * A closed diary as a real 3D object: front cover, spine, page edges and
 * back cover. It turns slowly on its own; drag to spin it.
 */
export function Book3D({ resolved, height }: { resolved: ResolvedLook; height: number }) {
  const g = resolved.geometry;
  const { look } = resolved;
  const reduce = useReducedMotion();
  const rot = useMotionValue(-28);
  const tilt = useMotionValue(8);
  const transform = useTransform([rot, tilt], ([y, x]) => `rotateX(${x}deg) rotateY(${y}deg)`);
  const dragging = useRef(false);

  useEffect(() => {
    if (reduce) return;
    let stop = false;
    let ctrl: ReturnType<typeof animate> | null = null;
    const swing = () => {
      if (stop || dragging.current) return;
      const target = rot.get() < -10 ? 22 : -38;
      ctrl = animate(rot, target, { duration: 5.5, ease: "easeInOut", onComplete: swing });
    };
    swing();
    return () => {
      stop = true;
      ctrl?.stop();
    };
  }, [rot, reduce]);

  const scale = height / g.H;
  const W = g.W;
  const H = g.H;

  return (
    <div
      className="relative mx-auto touch-none select-none"
      style={{ width: W * scale, height: H * scale, perspective: 1400, ...resolved.vars }}
      onPointerDown={(e) => {
        dragging.current = true;
        rot.stop();
        const x0 = e.clientX;
        const y0 = e.clientY;
        const r0 = rot.get();
        const t0 = tilt.get();
        const move = (ev: PointerEvent) => {
          rot.set(r0 + (ev.clientX - x0) * 0.5);
          tilt.set(Math.max(-25, Math.min(25, t0 - (ev.clientY - y0) * 0.25)));
        };
        const up = () => {
          dragging.current = false;
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
      }}
      aria-label="Preview of your diary. Drag to turn it."
      role="img"
    >
      <GeometryProvider value={g}>
        <div className="absolute left-0 top-0" style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: "0 0", perspective: 1400 / scale, transformStyle: "preserve-3d" }}>
          <motion.div className="absolute inset-0" style={{ transformStyle: "preserve-3d", transform }}>
            {/* front cover */}
            <div className="absolute inset-0" style={{ transform: `translateZ(${DEPTH / 2}px)`, backfaceVisibility: "hidden" }}>
              <CoverFront title={look.title} owner={look.owner} style={look.cover} foil={look.foil} />
              <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
                <ClosureView kind={look.closure} canUse={false} released={false} onRelease={() => {}} />
              </div>
            </div>
            {/* back cover */}
            <div
              className="absolute inset-0 rounded-l-[14px] rounded-r-[4px]"
              style={{ transform: `rotateY(180deg) translateZ(${DEPTH / 2}px)`, background: "var(--cover)", backgroundImage: "var(--grain)", backfaceVisibility: "hidden" }}
            />
            {/* spine (left) */}
            <div
              className="absolute top-0 grid place-items-center"
              style={{
                left: -DEPTH / 2,
                width: DEPTH,
                height: H,
                transform: "rotateY(-90deg)",
                background: "linear-gradient(90deg, var(--cover-shade), var(--cover) 40%, var(--cover-shade))",
                backgroundImage: "var(--grain)",
                backgroundColor: "var(--cover)",
              }}
            >
              <span className="font-display text-[20px] italic" style={{ writingMode: "vertical-rl", color: "var(--cover-accent)" }}>
                {look.title}
              </span>
            </div>
            {/* page edges (right, top, bottom) */}
            <div
              className="absolute top-[6px]"
              style={{
                left: W - DEPTH / 2 - 4,
                width: DEPTH - 4,
                height: H - 12,
                transform: "rotateY(90deg)",
                background: `repeating-linear-gradient(90deg, var(--paper) 0 2px, var(--paper-shade) 2px 3px)`,
                boxShadow: look.edge === "gilded" ? "inset 0 0 0 40px rgba(216,176,90,.55)" : undefined,
              }}
            />
            {[0, 1].map((i) => (
              <div
                key={i}
                className="absolute left-[2px]"
                style={{
                  top: i ? H - DEPTH / 2 - 6 : -DEPTH / 2 + 6,
                  width: W - 8,
                  height: DEPTH - 4,
                  transform: `rotateX(${i ? -90 : 90}deg)`,
                  background: "repeating-linear-gradient(180deg, var(--paper) 0 2px, var(--paper-shade) 2px 3px)",
                }}
              />
            ))}
            {/* ribbon tail */}
            <div
              className="absolute"
              style={{ left: W * 0.62, top: H - 4, width: 14, height: 44, background: "var(--ribbon)", transform: `translateZ(${DEPTH / 2 - 6}px)`, clipPath: "polygon(0 0,100% 0,100% 100%,50% 82%,0 100%)" }}
            />
          </motion.div>
        </div>
      </GeometryProvider>
    </div>
  );
}
