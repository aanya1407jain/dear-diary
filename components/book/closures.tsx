"use client";

import { motion } from "motion/react";
import { useGeometry } from "@/lib/book/geometry";
import type { Closure } from "@/lib/diaries/look";

type Props = { kind: Closure; canUse: boolean; released: boolean; onRelease: () => void };

/** The thing holding the diary shut. Drag it off to the right, or just tap it. */
export function ClosureView({ kind, canUse, released, onRelease }: Props) {
  const g = useGeometry();
  const common = {
    type: "button" as const,
    disabled: !canUse,
    drag: canUse ? ("x" as const) : false,
    dragConstraints: { left: 0, right: 140 },
    dragElastic: 0.15,
    dragSnapToOrigin: !released,
    onDragEnd: (_: unknown, info: { offset: { x: number } }) => {
      if (info.offset.x > 45) onRelease();
    },
    onClick: () => canUse && onRelease(),
    initial: false,
    className: `absolute ${canUse ? "cursor-grab active:cursor-grabbing" : "cursor-default"}`,
  };
  const leather = "linear-gradient(180deg, color-mix(in oklab, var(--cover-shade) 85%, white 8%), var(--cover-shade))";
  const pulse = canUse ? { scale: [1, 1.08, 1] } : { scale: 1 };
  const pulseT = canUse ? { repeat: Infinity, duration: 1.8, ease: "easeInOut" as const } : {};

  if (kind === "elastic") {
    return (
      <motion.button
        {...common}
        aria-label="Slide off the elastic band"
        animate={released ? { x: 110, opacity: 0 } : { x: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 22 }}
        style={{ right: g.W * 0.1, top: -10, width: 22, height: g.H + 20, touchAction: "none", backfaceVisibility: "hidden" }}
      >
        <motion.span
          className="absolute inset-0 rounded-[4px]"
          animate={canUse ? { scaleX: [1, 1.15, 1] } : { scaleX: 1 }}
          transition={pulseT}
          style={{
            background: "repeating-linear-gradient(180deg, var(--ribbon) 0 3px, color-mix(in oklab, var(--ribbon) 75%, black) 3px 5px)",
            boxShadow: "0 4px 8px rgba(0,0,0,.4), inset 0 0 0 1px rgba(0,0,0,.2)",
          }}
        />
      </motion.button>
    );
  }

  if (kind === "ribbon") {
    return (
      <motion.button
        {...common}
        aria-label="Untie the ribbon"
        animate={released ? { x: 120, rotate: 25, opacity: 0 } : { x: 0, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 180, damping: 18 }}
        style={{ right: -30, top: g.H / 2 - 40, width: g.W * 0.55, height: 80, touchAction: "none", backfaceVisibility: "hidden" }}
      >
        <span className="absolute right-[30px] top-[33px] h-[14px] w-full" style={{ background: "var(--ribbon)", boxShadow: "0 3px 6px rgba(0,0,0,.35)" }} />
        <motion.svg animate={pulse} transition={pulseT} className="absolute right-0 top-0" width="84" height="80" viewBox="0 0 84 80" aria-hidden>
          <path d="M42 40 C20 10 2 18 8 36 C12 50 30 48 42 40 Z" fill="var(--ribbon)" stroke="rgba(0,0,0,.25)" strokeWidth="2" />
          <path d="M42 40 C64 10 82 18 76 36 C72 50 54 48 42 40 Z" fill="var(--ribbon)" stroke="rgba(0,0,0,.25)" strokeWidth="2" />
          <path d="M40 42 L28 76 L36 72 L42 78 Z M44 42 L56 76 L48 72 L42 78 Z" fill="var(--ribbon)" opacity=".9" />
          <circle cx="42" cy="40" r="7" fill="var(--ribbon)" stroke="rgba(0,0,0,.3)" strokeWidth="2" />
        </motion.svg>
      </motion.button>
    );
  }

  if (kind === "padlock") {
    return (
      <motion.button
        {...common}
        aria-label="Open the little padlock"
        animate={released ? { y: 60, rotate: 30, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 160, damping: 16 }}
        style={{ right: -40, top: g.H / 2 - 50, width: 90, height: 110, touchAction: "none", backfaceVisibility: "hidden" }}
      >
        <span className="absolute right-[44px] top-[26px] h-[34px] w-[64px] rounded-l-[16px]" style={{ background: leather, boxShadow: "0 5px 9px rgba(0,0,0,.45)" }} />
        <motion.svg animate={pulse} transition={pulseT} className="absolute right-0 top-[10px]" width="56" height="84" viewBox="0 0 56 84" aria-hidden>
          <motion.path
            d="M14 36 V22 a14 14 0 0 1 28 0 V36"
            fill="none"
            stroke="#b9b9c4"
            strokeWidth="7"
            strokeLinecap="round"
            animate={released ? { y: -10 } : { y: 0 }}
          />
          <rect x="4" y="34" width="48" height="40" rx="9" fill="url(#brass)" stroke="#6b4b14" strokeWidth="2" />
          <defs>
            <radialGradient id="brass" cx="35%" cy="30%">
              <stop offset="0%" stopColor="#fff1c2" />
              <stop offset="40%" stopColor="#d9ad55" />
              <stop offset="100%" stopColor="#7a5418" />
            </radialGradient>
          </defs>
          <circle cx="28" cy="52" r="5" fill="#3a2a10" />
          <rect x="26" y="54" width="4" height="10" rx="2" fill="#3a2a10" />
        </motion.svg>
      </motion.button>
    );
  }

  // clasp
  return (
    <motion.button
      {...common}
      aria-label="Undo the clasp"
      animate={released ? { x: 120, rotate: 18, opacity: 0 } : { x: 0, rotate: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 220, damping: 20 }}
      className={`${common.className} top-1/2 flex -translate-y-1/2 items-center`}
      style={{ right: -26, height: 56, width: 120, backfaceVisibility: "hidden", touchAction: "none" }}
    >
      <span className="absolute right-0 h-[44px] w-[112px] rounded-l-[22px]" style={{ background: leather, boxShadow: "0 6px 10px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.08)" }}>
        <span className="absolute inset-[5px] rounded-l-[18px] border-2 border-dashed" style={{ borderColor: "color-mix(in oklab, var(--cover-accent) 45%, transparent)" }} />
      </span>
      <motion.span
        className="relative ml-3 block h-[34px] w-[34px] rounded-full"
        animate={pulse}
        transition={pulseT}
        style={{
          background: "radial-gradient(circle at 35% 30%, #fff1c2, #d9ad55 35%, #8b6320 75%, #5a3f12)",
          boxShadow: "0 3px 5px rgba(0,0,0,.5), inset 0 -2px 3px rgba(0,0,0,.35)",
        }}
      />
    </motion.button>
  );
}
