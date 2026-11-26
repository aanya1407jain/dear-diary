"use client";

import type { CSSProperties } from "react";
import type { DeskScene } from "@/themes/types";

/**
 * The six places your diary can live. Each is a surface, a few props and a
 * light source. Everything is CSS/SVG: no image downloads.
 */

const noise = (freq: string, matrix: string, seed = 7) =>
  `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='900' height='600'><filter id='w'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='4' seed='${seed}' stitchTiles='stitch'/><feColorMatrix values='${matrix}'/></filter><rect width='100%' height='100%' filter='url(%23w)'/></svg>")`;

const WOOD = noise("0.0035 0.09", "0 0 0 0 0.24  0 0 0 0 0.14  0 0 0 0 0.07  0 0 0 0.9 0");
const DARK_WOOD = noise("0.003 0.08", "0 0 0 0 0.16  0 0 0 0 0.07  0 0 0 0 0.05  0 0 0 0.95 0", 11);
const PALE_WOOD = noise("0.004 0.07", "0 0 0 0 0.86  0 0 0 0 0.82  0 0 0 0 0.76  0 0 0 0.5 0", 5);
const FABRIC = noise("0.006 0.006", "0 0 0 0 0.95  0 0 0 0 0.8  0 0 0 0 0.9  0 0 0 0.35 0", 3);

export const SURFACE: Record<DeskScene, CSSProperties> = {
  "wood-desk": { backgroundColor: "#2a1a10", backgroundImage: `${WOOD}, linear-gradient(180deg, #2b1b11, #1d120b)`, backgroundSize: "900px 600px, cover" },
  "candle-desk": { backgroundColor: "#1a0e0a", backgroundImage: `${DARK_WOOD}, linear-gradient(180deg, #24120c, #120806)`, backgroundSize: "900px 600px, cover" },
  bedsheet: {
    backgroundColor: "#d9c3e6",
    backgroundImage: `radial-gradient(60% 30% at 30% 20%, rgba(255,255,255,.35), transparent 70%), radial-gradient(50% 40% at 80% 70%, rgba(120,80,150,.25), transparent 70%), radial-gradient(40% 25% at 15% 80%, rgba(120,80,150,.2), transparent 70%), repeating-linear-gradient(115deg, rgba(255,255,255,.08) 0 18px, transparent 18px 60px), ${FABRIC}`,
  },
  windowsill: { backgroundColor: "#e8e2d6", backgroundImage: `${PALE_WOOD}, linear-gradient(180deg, #ece6da, #d8d0c0)`, backgroundSize: "900px 600px, cover" },
  "y2k-desk": {
    backgroundColor: "#2a1650",
    backgroundImage:
      "radial-gradient(70% 50% at 50% 40%, rgba(255,140,230,.22), transparent 70%), linear-gradient(rgba(159,243,255,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(159,243,255,.08) 1px, transparent 1px), linear-gradient(160deg, #3a1c6e, #1c0e3a)",
    backgroundSize: "auto, 48px 48px, 48px 48px, cover",
  },
  "craft-table": {
    backgroundColor: "#2f5a4a",
    backgroundImage:
      "linear-gradient(rgba(255,255,255,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.12) 1px, transparent 1px), linear-gradient(rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(160deg, #346353, #23443a)",
    backgroundSize: "100px 100px, 100px 100px, 20px 20px, 20px 20px, cover",
  },
};

/** Where the light comes from, as a CSS background for the glow layer. */
export const LIGHT: Record<DeskScene, string> = {
  "wood-desk": "radial-gradient(ellipse 55% 50% at 40% 36%, color-mix(in oklab, var(--room-glow) 30%, transparent) 0%, color-mix(in oklab, var(--room-glow) 9%, transparent) 50%, transparent 72%)",
  "candle-desk": "radial-gradient(ellipse 45% 45% at 72% 30%, rgba(255,170,80,.32) 0%, rgba(255,140,60,.08) 50%, transparent 72%)",
  bedsheet: "radial-gradient(ellipse 80% 30% at 50% 6%, rgba(255,220,240,.35), transparent 70%), radial-gradient(ellipse 60% 55% at 50% 50%, rgba(255,230,245,.12), transparent 70%)",
  windowsill: "radial-gradient(ellipse 60% 45% at 50% 0%, rgba(190,210,255,.35), transparent 70%), radial-gradient(ellipse 40% 40% at 45% 45%, rgba(255,240,200,.15), transparent 70%)",
  "y2k-desk": "radial-gradient(ellipse 50% 45% at 50% 40%, rgba(159,243,255,.18), transparent 70%)",
  "craft-table": "radial-gradient(ellipse 55% 50% at 42% 38%, rgba(255,226,170,.28), transparent 72%)",
};

/** How dark the room gets outside the light. */
export const DARKNESS: Record<DeskScene, string> = {
  "wood-desk": "radial-gradient(ellipse 75% 70% at 44% 45%, transparent 45%, rgba(8,4,1,.55) 75%, rgba(4,2,0,.85) 100%)",
  "candle-desk": "radial-gradient(ellipse 70% 65% at 55% 40%, transparent 35%, rgba(4,1,0,.7) 70%, rgba(2,0,0,.92) 100%)",
  bedsheet: "radial-gradient(ellipse 80% 75% at 50% 45%, transparent 50%, rgba(30,15,40,.45) 80%, rgba(20,10,30,.75) 100%)",
  windowsill: "radial-gradient(ellipse 80% 75% at 50% 40%, transparent 50%, rgba(20,25,40,.45) 80%, rgba(10,12,25,.75) 100%)",
  "y2k-desk": "radial-gradient(ellipse 80% 75% at 50% 45%, transparent 50%, rgba(10,0,30,.5) 80%, rgba(5,0,20,.8) 100%)",
  "craft-table": "radial-gradient(ellipse 75% 70% at 44% 45%, transparent 45%, rgba(5,15,10,.5) 75%, rgba(2,8,5,.82) 100%)",
};

export function SceneProps({ scene }: { scene: DeskScene }) {
  switch (scene) {
    case "bedsheet":
      return (
        <>
          <FairyLights />
          <Pillow />
        </>
      );
    case "candle-desk":
      return (
        <>
          <Candle />
          <OldBooks />
          <Quill />
        </>
      );
    case "windowsill":
      return (
        <>
          <Window />
          <Plant className="absolute bottom-[6%] left-[4%] hidden w-36 md:block" />
          <Plant className="absolute right-[5%] top-[30%] hidden w-28 md:block" small />
        </>
      );
    case "y2k-desk":
      return (
        <>
          <Cd />
          <GelPens />
          <ButterflyClip />
        </>
      );
    case "craft-table":
      return (
        <>
          <WashiRolls />
          <Twine />
          <Lamp />
        </>
      );
    case "wood-desk":
    default:
      return (
        <>
          <Mug />
          <Pencil />
          <Lamp />
        </>
      );
  }
}

// ───────────── props ─────────────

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
    <svg className="absolute -left-24 -top-28 sm:-left-10 sm:-top-16" width="300" height="260" viewBox="0 0 300 260" aria-hidden>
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

function FairyLights() {
  const bulbs = Array.from({ length: 14 }, (_, i) => i);
  return (
    <svg className="absolute inset-x-0 top-0 h-32 w-full" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden>
      <path d="M-10 30 Q 125 110 250 40 T 500 40 T 750 40 T 1010 30" fill="none" stroke="#5a4a60" strokeWidth="2" />
      {bulbs.map((i) => {
        const x = 20 + i * 70;
        const y = 40 + Math.sin((i / 13) * Math.PI * 4) * 28 + 12;
        const c = ["#ffe59a", "#ffc8e8", "#c9f2ff", "#fff3c4"][i % 4];
        return (
          <g key={i} className="dd-twinkle" style={{ animationDelay: `${(i * 0.37) % 2.4}s` }}>
            <circle cx={x} cy={y} r="16" fill={c} opacity=".25" />
            <ellipse cx={x} cy={y} rx="5" ry="7" fill={c} />
          </g>
        );
      })}
    </svg>
  );
}

function Pillow() {
  return (
    <div
      aria-hidden
      className="absolute -right-24 -top-20 hidden h-72 w-96 rotate-[-12deg] rounded-[60px] md:block"
      style={{ background: "radial-gradient(70% 70% at 40% 40%, #fff6fb, #efd9ea)", boxShadow: "0 30px 50px rgba(60,20,70,.35), inset 0 -10px 30px rgba(150,100,160,.25)" }}
    />
  );
}

function Candle() {
  return (
    <svg className="absolute right-[7%] top-[6%] w-24 md:w-28" viewBox="0 0 100 200" aria-hidden>
      <ellipse cx="50" cy="190" rx="40" ry="10" fill="rgba(0,0,0,.5)" />
      <ellipse cx="50" cy="60" rx="46" ry="46" fill="rgba(255,170,80,.18)" className="dd-flicker" />
      <rect x="30" y="80" width="40" height="105" rx="6" fill="#efe3c8" />
      <path d="M30 84 q8 14 0 30 M70 90 q-6 18 0 28" stroke="#dccfae" strokeWidth="4" fill="none" />
      <path d="M50 80 v-8" stroke="#2b1a10" strokeWidth="2" />
      <path className="dd-flicker" d="M50 34 C60 50 58 66 50 72 C42 66 40 50 50 34 Z" fill="#ffcc66" />
      <path className="dd-flicker" d="M50 50 C55 58 54 66 50 69 C46 66 45 58 50 50 Z" fill="#fff6d8" />
    </svg>
  );
}

function OldBooks() {
  return (
    <svg className="absolute bottom-[6%] left-[3%] hidden w-48 md:block" viewBox="0 0 200 120" aria-hidden>
      <rect x="10" y="78" width="180" height="30" rx="3" fill="#4a1e22" />
      <rect x="22" y="48" width="160" height="30" rx="3" fill="#1f3a2e" />
      <rect x="16" y="20" width="150" height="28" rx="3" fill="#5a3a24" />
      {[90, 60, 32].map((y) => (
        <rect key={y} x="20" y={y} width="140" height="3" fill="#d4af5f" opacity=".7" />
      ))}
    </svg>
  );
}

function Quill() {
  return (
    <svg className="absolute bottom-[14%] right-[8%] hidden w-40 rotate-[18deg] md:block" viewBox="0 0 160 60" aria-hidden>
      <ellipse cx="22" cy="44" rx="16" ry="10" fill="#141414" />
      <path d="M30 40 L150 6" stroke="#cfc4b0" strokeWidth="2" />
      <path d="M60 32 C90 0 140 -4 150 6 C120 14 100 30 60 32 Z" fill="#efe6d6" opacity=".9" />
    </svg>
  );
}

function Window() {
  return (
    <div aria-hidden className="absolute left-1/2 top-0 hidden h-[22%] w-[70%] -translate-x-1/2 md:block">
      <div className="absolute inset-0 rounded-b-md" style={{ background: "linear-gradient(180deg, #0d1430, #26305a)", boxShadow: "inset 0 0 0 10px #f4f1ea, 0 10px 20px rgba(0,0,0,.25)" }} />
      <div className="absolute inset-y-0 left-1/2 w-[10px] -translate-x-1/2 bg-[#f4f1ea]" />
      <div className="absolute right-[18%] top-[22%] h-10 w-10 rounded-full" style={{ background: "#fdf6d8", boxShadow: "0 0 30px 8px rgba(253,246,216,.4)" }} />
      {[12, 30, 44, 62, 80].map((x, i) => (
        <span key={x} className="dd-twinkle absolute h-1 w-1 rounded-full bg-white" style={{ left: `${x}%`, top: `${20 + ((i * 17) % 50)}%`, animationDelay: `${i * 0.6}s` }} />
      ))}
    </div>
  );
}

function Plant({ className, small }: { className: string; small?: boolean }) {
  return (
    <svg className={className} viewBox="0 0 120 140" aria-hidden>
      <ellipse cx="60" cy="132" rx="40" ry="8" fill="rgba(0,0,0,.25)" />
      <path d="M32 92 h56 l-8 40 h-40 z" fill="#d98b6a" />
      <rect x="28" y="86" width="64" height="10" rx="3" fill="#c97a5a" />
      {(small ? [-30, 0, 30] : [-50, -25, 0, 25, 50]).map((a, i) => (
        <path key={i} d="M60 88 C 50 50, 55 30, 60 10 C 68 30, 70 50, 60 88 Z" fill={i % 2 ? "#6f9a5a" : "#8fb59a"} transform={`rotate(${a} 60 88)`} />
      ))}
    </svg>
  );
}

function Cd() {
  return (
    <div
      aria-hidden
      className="absolute right-[6%] top-[10%] hidden h-36 w-36 rounded-full md:block"
      style={{
        background: "conic-gradient(from 30deg, #ffb8f0, #b8a6ff, #9ff3ff, #d8ffb8, #ffe0a8, #ffb8f0)",
        boxShadow: "0 18px 30px rgba(0,0,0,.45), inset 0 0 0 52px rgba(255,255,255,.18)",
        maskImage: "radial-gradient(circle, transparent 11px, black 12px)",
      }}
    />
  );
}

function GelPens() {
  return (
    <svg className="absolute bottom-[8%] right-[8%] hidden w-52 rotate-[-20deg] md:block" viewBox="0 0 200 60" aria-hidden>
      {["#ff8ae2", "#9ff3ff", "#c9b3f0"].map((c, i) => (
        <g key={c} transform={`translate(0 ${i * 18})`}>
          <rect x="10" y="4" width="160" height="10" rx="5" fill={c} opacity=".85" />
          <rect x="170" y="5" width="18" height="8" rx="2" fill="#fff" opacity=".8" />
          <circle cx="40" cy="9" r="2" fill="#fff" />
        </g>
      ))}
    </svg>
  );
}

function ButterflyClip() {
  return (
    <svg className="absolute left-[6%] top-[14%] hidden w-24 md:block" viewBox="0 0 80 64" aria-hidden>
      <path d="M40 32 C24 2 2 8 8 26 C12 40 30 38 40 32 C50 38 68 40 72 26 C78 8 56 2 40 32 Z" fill="#9ff3ff" opacity=".85" stroke="#fff" strokeWidth="2" />
      <path d="M40 34 C30 50 18 60 22 48 M40 34 C50 50 62 60 58 48" stroke="#fff" strokeWidth="2" fill="#ff8ae2" opacity=".85" />
    </svg>
  );
}

function WashiRolls() {
  return (
    <svg className="absolute right-[5%] top-[8%] hidden w-44 md:block" viewBox="0 0 180 100" aria-hidden>
      {[
        ["#f6b8c8", 40, 50],
        ["#b8e3c8", 110, 40],
        ["#ffe59a", 80, 80],
      ].map(([c, x, y], i) => (
        <g key={i}>
          <circle cx={x as number} cy={y as number} r="30" fill={c as string} opacity=".9" />
          <circle cx={x as number} cy={y as number} r="16" fill="#23443a" />
        </g>
      ))}
    </svg>
  );
}

function Twine() {
  return (
    <svg className="absolute bottom-[6%] left-[4%] hidden w-40 md:block" viewBox="0 0 160 100" aria-hidden>
      <ellipse cx="60" cy="60" rx="44" ry="34" fill="#c9a77a" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M${20 + i * 14} 36 q 6 24 0 48`} stroke="#a8855a" strokeWidth="3" fill="none" />
      ))}
      <path d="M100 60 C 130 50, 140 80, 158 70" stroke="#c9a77a" strokeWidth="3" fill="none" />
    </svg>
  );
}
