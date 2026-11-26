"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { gsap, prefersReducedMotion, ScrollTrigger } from "./motion";

// ───────────────── ink cursor ─────────────────

/**
 * A tiny pen nib follows the mouse and leaves a fading ink trail.
 * Only on mouse/trackpad devices, never with reduced motion.
 */
export function InkCursor() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const nib = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    // Decide after mount (needs matchMedia).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOn(window.matchMedia("(pointer: fine)").matches && !prefersReducedMotion());
  }, []);

  useEffect(() => {
    if (!on) return;
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = () => {
      c.width = innerWidth * dpr;
      c.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    window.addEventListener("resize", size);
    document.documentElement.classList.add("ink-cursor");

    const pts: { x: number; y: number; t: number }[] = [];
    let raf = 0;
    let hover = false;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pts.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      const el = e.target as HTMLElement;
      hover = !!el.closest("a, button, [data-sticker], summary");
      if (nib.current) nib.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px) rotate(-35deg) scale(${hover ? 1.35 : 1})`;
    };
    window.addEventListener("pointermove", move, { passive: true });

    const draw = () => {
      const now = performance.now();
      while (pts.length && now - pts[0].t > 700) pts.shift();
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const life = 1 - (now - b.t) / 700;
        const speed = Math.hypot(b.x - a.x, b.y - a.y);
        ctx.strokeStyle = `rgba(242, 184, 102, ${0.55 * life})`;
        ctx.lineWidth = Math.max(0.6, 3.2 - speed * 0.06) * life;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("resize", size);
      document.documentElement.classList.remove("ink-cursor");
    };
  }, [on]);

  if (!on) return null;
  return (
    <>
      <canvas ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 z-[90]" style={{ width: "100vw", height: "100vh" }} />
      <div ref={nib} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[91] -ml-[3px] -mt-[30px] transition-[scale] duration-150" style={{ transformOrigin: "3px 30px" }}>
        <svg width="16" height="34" viewBox="0 0 16 34">
          <path d="M8 34 L2 18 Q1 10 8 2 Q15 10 14 18 Z" fill="#e9c46a" stroke="#3b2a4a" strokeWidth="1.2" />
          <path d="M8 34 L8 16" stroke="#3b2a4a" strokeWidth="1" />
          <circle cx="8" cy="15" r="1.6" fill="#3b2a4a" />
        </svg>
      </div>
    </>
  );
}

// ───────────────── stickers ─────────────────

/** A die-cut sticker: wobbles on hover, peels at the corner, and you can drag it around. */
export function Sticker({ src, size = 96, className, rotate = 0, label }: { src: string; size?: number; className?: string; rotate?: number; label: string }) {
  return (
    <motion.div
      data-sticker
      drag
      dragMomentum
      dragElastic={0.2}
      whileHover={{ rotate: [rotate, rotate - 6, rotate + 5, rotate - 2, rotate], scale: 1.06, transition: { duration: 0.6 } }}
      whileDrag={{ scale: 1.12, rotate: rotate + 8, zIndex: 50 }}
      initial={{ rotate }}
      className={`group absolute cursor-grab touch-none active:cursor-grabbing ${className ?? ""}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" draggable={false} className="h-full w-full select-none" style={{ filter: "drop-shadow(0 6px 8px rgba(0,0,0,.28))" }} />
      {/* the corner lifting off */}
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-[6%] right-[6%] h-0 w-0 transition-all duration-300 group-hover:h-[26%] group-hover:w-[26%]"
        style={{
          background: "linear-gradient(135deg, transparent 49%, rgba(0,0,0,.16) 50%, #fdfbf6 54%, #e9e2d3 100%)",
          borderTopLeftRadius: "60%",
          boxShadow: "-2px -2px 4px rgba(0,0,0,.15)",
        }}
      />
    </motion.div>
  );
}

// ───────────────── marquee ─────────────────

/** A strip of handwritten phrases drifting by; leans a little with scroll speed. */
export function Marquee({ phrases, reverse, tone = "paper" }: { phrases: string[]; reverse?: boolean; tone?: "paper" | "ink" }) {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersReducedMotion() || !strip.current) return;
    const el = strip.current;
    const skew = gsap.quickTo(el, "skewX", { duration: 0.5, ease: "power3" });
    const st = ScrollTrigger.create({
      onUpdate: (self) => skew(Math.max(-8, Math.min(8, self.getVelocity() / -300))),
    });
    return () => st.kill();
  }, []);
  const row = [...phrases, ...phrases];
  return (
    <div
      className={`relative overflow-hidden py-4 ${tone === "paper" ? "bg-paper text-ink" : "bg-ink text-paper"}`}
      style={{ transform: `rotate(${reverse ? 1.2 : -1.2}deg)`, boxShadow: "0 8px 20px rgba(0,0,0,.25)" }}
      aria-hidden
    >
      <div ref={strip}>
        <div className="flex w-max gap-10 whitespace-nowrap font-hand text-3xl sm:text-4xl" style={{ animation: `marquee ${phrases.length * 6}s linear infinite ${reverse ? "reverse" : ""}` }}>
          {row.map((p, i) => (
            <span key={i} className="flex items-center gap-10">
              {p}
              <span className="text-accent">✿</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ───────────────── line-by-line reveal ─────────────────

/** Big text that rises into view one line at a time as you scroll to it. */
export function RevealLines({ lines, className, lineClassName }: { lines: ReactNode[]; className?: string; lineClassName?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current || prefersReducedMotion()) return;
    const inner = ref.current.querySelectorAll("[data-line]");
    const tw = gsap.fromTo(
      inner,
      { yPercent: 110, rotate: 3 },
      { yPercent: 0, rotate: 0, duration: 1.1, ease: "expo.out", stagger: 0.12, scrollTrigger: { trigger: ref.current, start: "top 82%" } },
    );
    return () => {
      tw.scrollTrigger?.kill();
      tw.kill();
    };
  }, []);
  return (
    <div ref={ref} className={className}>
      {lines.map((l, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em]">
          <span data-line className={`block ${lineClassName ?? ""}`}>
            {l}
          </span>
        </span>
      ))}
    </div>
  );
}
