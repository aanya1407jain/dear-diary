"use client";

import { useEffect, useState, type ReactNode } from "react";
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion } from "motion/react";
import { playBurn, playTear } from "@/lib/sound/sfx";

export type LetGoMode = "tear" | "burn";

// A jagged tear line down the middle (x in %, from top to bottom).
const TEAR = [52, 47, 55, 49, 57, 50, 46, 54, 48, 53, 45, 51, 56, 49, 52];
const tearPath = (side: "left" | "right") => {
  const pts = TEAR.map((x, i) => `${x}% ${(i / (TEAR.length - 1)) * 100}%`);
  return side === "left" ? `polygon(0 0, ${pts.join(", ")}, 0 100%)` : `polygon(100% 0, ${pts.join(", ")}, 100% 100%)`;
};

/**
 * The goodbye animation for a page or a letter.
 *   tear: rip down the middle, both halves crumple and fall away.
 *   burn: an ember edge creeps across from a corner and the page turns to ash.
 * Calls onDone when it has finished.
 */
export function LetGo({ mode, width, height, children, onDone }: { mode: LetGoMode; width: number; height: number; children: ReactNode; onDone: () => void }) {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState(0);
  const r = useMotionValue(0);
  const mask = useMotionTemplate`radial-gradient(circle at 88% 100%, transparent ${r}%, black calc(${r}% + 7%))`;
  const ember = useMotionTemplate`radial-gradient(circle at 88% 100%, transparent ${r}%, rgba(255,190,90,.95) calc(${r}% + .6%), rgba(220,80,20,.9) calc(${r}% + 2%), rgba(60,20,5,.85) calc(${r}% + 4%), transparent calc(${r}% + 7.5%))`;

  useEffect(() => {
    if (reduce) {
      const t = setTimeout(onDone, 400);
      return () => clearTimeout(t);
    }
    if (mode === "burn") {
      playBurn();
      const c = animate(r, 150, { duration: 8, ease: [0.55, 0, 0.45, 1], onComplete: onDone }); // slow, gentle burn
      return () => c.stop();
    }
    playTear();
    const t1 = setTimeout(() => setStage(1), 1200);
    const t2 = setTimeout(onDone, 3400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [mode, r, onDone, reduce]);

  if (reduce) {
    return (
      <motion.div initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.35 }} style={{ width, height, position: "relative" }}>
        {children}
      </motion.div>
    );
  }

  if (mode === "burn") {
    return (
      <div style={{ width, height, position: "relative" }}>
        <motion.div style={{ position: "absolute", inset: 0, WebkitMaskImage: mask, maskImage: mask }}>{children}</motion.div>
        <motion.div aria-hidden style={{ position: "absolute", inset: -2, background: ember, mixBlendMode: "normal", filter: "blur(.6px)" }} />
        {Array.from({ length: 30 }).map((_, i) => (
          <motion.span
            key={i}
            aria-hidden
            className="absolute h-1 w-1 rounded-full"
            style={{ background: i % 2 ? "#ffb347" : "#ffd27a", left: `${55 + ((i * 37) % 45)}%`, bottom: `${(i * 13) % 40}%` }}
            initial={{ opacity: 0, y: 0 }}
            animate={{ opacity: [0, 1, 0], y: -80 - (i % 5) * 30, x: ((i % 3) - 1) * 20 }}
            transition={{ duration: 2, delay: 0.6 + i * 0.24, ease: "easeOut" }}
          />
        ))}
      </div>
    );
  }

  // tear
  const half = (side: "left" | "right") => (
    <motion.div
      className="absolute inset-0"
      style={{ clipPath: tearPath(side), transformOrigin: side === "left" ? "30% 50%" : "70% 50%" }}
      initial={{ x: 0, rotate: 0 }}
      animate={
        stage === 0
          ? { x: side === "left" ? -26 : 26, rotate: side === "left" ? -5 : 6 }
          : { x: side === "left" ? -60 : 60, y: height * 0.9, rotate: side === "left" ? -140 : 160, scale: 0.18, borderRadius: "45%", opacity: 0 }
      }
      transition={stage === 0 ? { type: "spring", stiffness: 70, damping: 12 } : { duration: 1.9, ease: [0.45, 0, 0.7, 0.2] }}
    >
      {children}
    </motion.div>
  );
  return (
    <div style={{ width, height, position: "relative" }}>
      {half("left")}
      {half("right")}
    </div>
  );
}
