"use client";

import { motion, useMotionValue, useSpring, useTransform, useReducedMotion, type MotionValue } from "motion/react";
import { useEffect, type ReactNode } from "react";

/**
 * The room: a wooden desk at night, a lamp throwing a warm pool of light,
 * a mug and a pencil. Layers drift a little with the mouse (or phone tilt)
 * for depth. Pure CSS/SVG, no image downloads.
 */

const WOOD = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='900' height='600'><filter id='w'><feTurbulence type='fractalNoise' baseFrequency='0.0035 0.09' numOctaves='4' seed='7' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.24  0 0 0 0 0.14  0 0 0 0 0.07  0 0 0 0.9 0'/></filter><rect width='100%' height='100%' filter='url(%23w)'/></svg>")`;

function useParallax() {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 60, damping: 18 });
  const sy = useSpring(y, { stiffness: 60, damping: 18 });

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX / window.innerWidth - 0.5);
      y.set(e.clientY / window.innerHeight - 0.5);
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      x.set(Math.max(-0.5, Math.min(0.5, e.gamma / 60)));
      y.set(Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 60)));
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("deviceorientation", onTilt);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, [reduce, x, y]);

  return { sx, sy };
}

function Layer({ depth, sx, sy, className, children }: { depth: number; sx: MotionValue<number>; sy: MotionValue<number>; className?: string; children?: ReactNode }) {
  const tx = useTransform(sx, (v) => v * depth);
  const ty = useTransform(sy, (v) => v * depth);
  return (
    <motion.div className={className} style={{ x: tx, y: ty }}>
      {children}
    </motion.div>
  );
}

export function DeskScene({ children, dim }: { children: ReactNode; dim?: boolean }) {
  const { sx, sy } = useParallax();
  return (
    <main className="room-grain fixed inset-0 overflow-hidden" style={{ background: "var(--room)" }}>
      {/* Ink waver for handwriting: a tiny, low-frequency displacement (visual only). */}
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter id="dd-wobble" x="-2%" y="-2%" width="104%" height="104%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018 0.03" numOctaves="2" seed="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      {/* desk surface */}
      <Layer depth={-10} sx={sx} sy={sy} className="absolute -inset-10">
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: "#2a1a10",
            backgroundImage: `${WOOD}, linear-gradient(180deg, #2b1b11, #1d120b)`,
            backgroundSize: "900px 600px, cover",
          }}
        />
        {/* plank seams */}
        <div
          className="absolute inset-0 opacity-50"
          style={{ backgroundImage: "repeating-linear-gradient(180deg, transparent 0 239px, rgba(0,0,0,.55) 239px 241px, rgba(255,220,170,.05) 241px 242px)" }}
        />
      </Layer>

      {/* lamp pool + room darkness */}
      <Layer depth={6} sx={sx} sy={sy} className="pointer-events-none absolute -inset-10">
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{
            opacity: dim ? 0.75 : 1,
            background:
              "radial-gradient(ellipse 55% 50% at 40% 36%, color-mix(in oklab, var(--room-glow) 30%, transparent) 0%, color-mix(in oklab, var(--room-glow) 9%, transparent) 50%, transparent 72%)",
            mixBlendMode: "normal",
          }}
        />
      </Layer>

      {/* props: mug + pencil */}
      <Layer depth={-16} sx={sx} sy={sy} className="pointer-events-none absolute inset-0">
        <Mug />
        <Pencil />
      </Layer>

      {/* lamp head peeking in from the top-left */}
      <Layer depth={-22} sx={sx} sy={sy} className="pointer-events-none absolute -left-24 -top-28 sm:-left-10 sm:-top-16">
        <Lamp />
      </Layer>

      {/* the diary */}
      <Layer depth={-14} sx={sx} sy={sy} className="absolute inset-0">
        {children}
      </Layer>

      {/* room darkness: everything outside the lamp's reach falls off into the night */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-opacity duration-700"
        style={{
          background:
            "radial-gradient(ellipse 75% 70% at 44% 45%, transparent 45%, rgba(8,4,1,.55) 75%, rgba(4,2,0,.85) 100%)",
          opacity: dim ? 0.85 : 1,
        }}
      />
    </main>
  );
}

function Mug() {
  return (
    <svg className="absolute right-[6%] top-[12%] hidden w-28 opacity-90 md:block" viewBox="0 0 120 120" aria-hidden>
      <defs>
        <radialGradient id="mugTop" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#6b3a1c" />
          <stop offset="70%" stopColor="#3d200e" />
          <stop offset="100%" stopColor="#c9b79a" />
        </radialGradient>
      </defs>
      <ellipse cx="62" cy="70" rx="44" ry="40" fill="rgba(0,0,0,.45)" />
      <circle cx="56" cy="58" r="40" fill="#e9dcc4" />
      <circle cx="56" cy="58" r="33" fill="url(#mugTop)" />
      <path d="M92 50 q22 4 16 22 q-5 13 -20 8" fill="none" stroke="#e9dcc4" strokeWidth="8" strokeLinecap="round" />
      <ellipse cx="46" cy="48" rx="12" ry="6" fill="rgba(255,240,220,.18)" />
    </svg>
  );
}

function Pencil() {
  return (
    <svg className="absolute bottom-[10%] right-[10%] hidden w-56 rotate-[-28deg] md:block" viewBox="0 0 240 24" aria-hidden>
      <rect x="4" y="10" width="200" height="12" rx="2" fill="rgba(0,0,0,.4)" />
      <rect x="20" y="4" width="180" height="14" fill="#d9a441" />
      <rect x="20" y="4" width="180" height="4" fill="#f0c766" />
      <rect x="196" y="4" width="22" height="14" fill="#b8b8b8" />
      <rect x="216" y="4" width="16" height="14" rx="3" fill="#e58aa0" />
      <polygon points="20,4 20,18 2,11" fill="#e9c9a0" />
      <polygon points="8,8.5 8,13.5 2,11" fill="#2b2b2b" />
    </svg>
  );
}

function Lamp() {
  return (
    <svg width="300" height="260" viewBox="0 0 300 260" aria-hidden>
      <defs>
        <radialGradient id="bulb" cx="60%" cy="70%" r="40%">
          <stop offset="0%" stopColor="#fff4d6" />
          <stop offset="60%" stopColor="#ffcf7a" stopOpacity=".8" />
          <stop offset="100%" stopColor="#ffb347" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="shade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3b2a1e" />
          <stop offset="100%" stopColor="#120a05" />
        </linearGradient>
      </defs>
      <path d="M40 0 L110 120" stroke="#2a1d14" strokeWidth="9" strokeLinecap="round" />
      <path d="M78 96 L196 150 L170 214 L64 150 Z" fill="url(#shade)" />
      <path d="M78 96 L196 150" stroke="#5a4330" strokeWidth="3" />
      <ellipse cx="160" cy="190" rx="70" ry="44" fill="url(#bulb)" />
    </svg>
  );
}
