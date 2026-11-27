"use client";

import type { CSSProperties, ReactNode } from "react";
import { BOOKMARK_FONTS, type BookmarkDesignId, type BookmarkFont, type BookmarkInk } from "@/lib/bookmarks/designs";

export type BookmarkLook = {
  designId: BookmarkDesignId;
  message: string;
  font: BookmarkFont;
  ink: BookmarkInk;
  orientation: "vertical" | "horizontal";
  /** Satin ribbon colour (and accent for the other designs). */
  color: string;
};

const INK_CSS: Record<BookmarkInk, CSSProperties> = {
  gold: {
    backgroundImage: "linear-gradient(135deg,#8a6420,#f7e2a6 40%,#b8892f 62%,#f3d98a 82%,#9a7228)",
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    color: "transparent",
    filter: "drop-shadow(0 .5px 0 rgba(0,0,0,.25))",
  },
  espresso: { color: "#3b2416" },
  rose: { color: "#b8325f" },
  cream: { color: "#fbf3e4", textShadow: "0 1px 1px rgba(0,0,0,.35)" },
};

/** The paper/fabric of each design, drawn in a 100×300 box. */
function Art({ id, color, uid }: { id: BookmarkDesignId; color: string; uid: string }) {
  const p = (s: string) => `${s}-${uid}`;
  switch (id) {
    case "botanical":
      return (
        <>
          <defs>
            <linearGradient id={p("resin")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity=".75" />
              <stop offset="1" stopColor="#eaf2ee" stopOpacity=".55" />
            </linearGradient>
          </defs>
          <rect x="3" y="3" width="94" height="294" rx="12" fill={`url(#${p("resin")})`} stroke="#fff" strokeWidth="2" />
          <rect x="8" y="8" width="84" height="284" rx="9" fill="none" stroke="#fff" strokeOpacity=".7" />
          {/* pressed stems */}
          <g stroke="#6f8f5a" strokeWidth="1.3" fill="none" strokeLinecap="round">
            <path d="M30 290 C 28 240, 38 210, 34 170" />
            <path d="M70 292 C 74 250, 62 228, 66 196" />
            <path d="M50 294 C 50 262, 48 246, 52 226" />
          </g>
          <g fill="#f4c6d6">
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx="34" cy="162" rx="4.5" ry="8" transform={`rotate(${a} 34 170)`} />
            ))}
          </g>
          <circle cx="34" cy="170" r="3" fill="#f2b84b" />
          <g fill="#c9b3f0">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <ellipse key={i} cx={66 + (i % 2 ? 3 : -3)} cy={198 + i * 6} rx="3" ry="4.5" />
            ))}
          </g>
          {/* baby's breath */}
          <g fill="#fff" stroke="#d9d4c7" strokeWidth=".5">
            {[
              [50, 222],
              [45, 216],
              [56, 214],
              [52, 207],
              [60, 222],
              [42, 226],
            ].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" />
            ))}
          </g>
          {/* gold leaf flecks */}
          <g fill="#d8b25a" opacity=".9">
            <path d="M20 60 l5 -2 2 4 -4 3z" />
            <path d="M78 110 l4 2 -2 4 -4 -1z" />
            <path d="M24 130 l3 1 -1 3 -3 -1z" />
            <path d="M74 40 l3 -1 1 3 -3 1z" />
            <path d="M60 140 l2 2 -2 2 -2 -2z" />
          </g>
        </>
      );
    case "library":
      return (
        <>
          <rect x="3" y="3" width="94" height="294" rx="4" fill="#f1e3c2" stroke="#c9b48a" />
          <rect x="3" y="3" width="94" height="294" rx="4" fill="url(#none)" />
          <text x="50" y="44" textAnchor="middle" fontSize="8" letterSpacing="1.5" fill="#7a2a24" fontFamily="'Courier New',monospace" fontWeight="700">
            DATE DUE
          </text>
          <line x1="14" y1="50" x2="86" y2="50" stroke="#7a2a24" strokeWidth="1" />
          {Array.from({ length: 11 }).map((_, i) => (
            <line key={i} x1="14" x2="86" y1={68 + i * 20} y2={68 + i * 20} stroke="#9fb5c9" strokeWidth=".8" />
          ))}
          <line x1="40" y1="50" x2="40" y2="288" stroke="#d68a8a" strokeWidth=".8" />
          <g fill="#2a4f7a" opacity=".55" fontFamily="'Courier New',monospace" fontSize="7">
            <text x="16" y="64" transform="rotate(-3 16 64)">MAR 14</text>
            <text x="16" y="104" transform="rotate(2 16 104)">JUN 02</text>
          </g>
          {/* tassel hole + braid */}
          <circle cx="50" cy="20" r="4.5" fill="#fff" stroke="#b99f73" strokeWidth="1.5" />
          <path d="M50 20 C 46 8, 40 0, 36 -14" stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M50 20 C 52 8, 46 0, 40 -14" stroke={color} strokeWidth="1.6" strokeDasharray="2 2" fill="none" />
        </>
      );
    case "coquette":
      return (
        <>
          <defs>
            <mask id={p("scallop")}>
              <rect x="0" y="0" width="100" height="300" fill="#fff" />
              {Array.from({ length: 16 }).map((_, i) => (
                <g key={i}>
                  <circle cx="0" cy={i * 19 + 9} r="5" fill="#000" />
                  <circle cx="100" cy={i * 19 + 9} r="5" fill="#000" />
                </g>
              ))}
            </mask>
          </defs>
          <rect x="2" y="2" width="96" height="296" rx="10" fill="#f9d7e0" mask={`url(#${p("scallop")})`} />
          <rect x="13" y="12" width="74" height="276" rx="6" fill="#fff6f0" stroke="#f1b5c6" strokeDasharray="3 3" />
          {/* lace trim */}
          <g fill="none" stroke="#fff" strokeWidth="1.6">
            {Array.from({ length: 7 }).map((_, i) => (
              <path key={i} d={`M${14 + i * 10.5} 270 a5 5 0 0 0 10.5 0`} />
            ))}
          </g>
          <g fill="#fff" opacity=".9">
            {Array.from({ length: 7 }).map((_, i) => (
              <circle key={i} cx={19.25 + i * 10.5} cy="277" r="1.4" />
            ))}
          </g>
          {/* satin bow */}
          <g transform="translate(50 26)">
            <path d="M0 0 C -14 -16 -30 -8 -26 4 C -22 14 -8 8 0 0Z" fill={color} stroke="#fff" strokeWidth="1.5" />
            <path d="M0 0 C 14 -16 30 -8 26 4 C 22 14 8 8 0 0Z" fill={color} stroke="#fff" strokeWidth="1.5" />
            <path d="M-3 2 L-12 26 M3 2 L12 26" stroke={color} strokeWidth="5" strokeLinecap="round" />
            <circle r="5" fill={color} stroke="#fff" strokeWidth="1.5" />
          </g>
        </>
      );
    case "celestial":
      return (
        <>
          <rect x="3" y="3" width="94" height="294" rx="6" fill="#1b2148" />
          <rect x="9" y="9" width="82" height="282" rx="3" fill="none" stroke="#d8b25a" strokeWidth=".9" />
          <rect x="12" y="12" width="76" height="276" rx="2" fill="none" stroke="#d8b25a" strokeWidth=".5" opacity=".7" />
          <path d="M60 30 A16 16 0 1 0 70 58 A12 12 0 1 1 60 30Z" fill="#e9c66f" />
          <g fill="#f3d98a">
            {[
              [24, 44, 1.3],
              [78, 96, 1],
              [22, 120, 1.6],
              [74, 160, 1.1],
              [30, 230, 1.2],
              [70, 252, 1.5],
              [50, 200, 0.8],
            ].map(([x, y, r]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
            ))}
            <path d="M28 80 l1.6 4.4 4.4 1.6 -4.4 1.6 -1.6 4.4 -1.6 -4.4 -4.4 -1.6 4.4 -1.6z" />
            <path d="M74 214 l1.2 3.3 3.3 1.2 -3.3 1.2 -1.2 3.3 -1.2 -3.3 -3.3 -1.2 3.3 -1.2z" />
          </g>
          {/* fine-line botanical */}
          <g stroke="#d8b25a" strokeWidth=".8" fill="none" opacity=".85">
            <path d="M50 288 C 50 270, 50 262, 50 246" />
            <path d="M50 270 q -10 -4 -14 -14 M50 262 q 10 -4 14 -14 M50 254 q -8 -3 -10 -10" />
          </g>
        </>
      );
    case "gingham":
      return (
        <>
          <defs>
            <pattern id={p("g")} width="16" height="16" patternUnits="userSpaceOnUse">
              <rect width="16" height="16" fill="#fff8ef" />
              <rect width="8" height="16" fill={color} opacity=".45" />
              <rect width="16" height="8" fill={color} opacity=".45" />
            </pattern>
          </defs>
          <rect x="3" y="3" width="94" height="294" rx="8" fill={`url(#${p("g")})`} />
          <rect x="8" y="8" width="84" height="284" rx="5" fill="none" stroke="#fff" strokeWidth="1.6" strokeDasharray="4 3" />
          <g transform="translate(50 248)">
            <path d="M-2 -18 q4 -10 14 -12 M-2 -18 q-8 4 -12 12" stroke="#4f7a3a" strokeWidth="1.8" fill="none" />
            <path d="M8 -28 q6 -4 12 -1 q-6 3 -12 1z" fill="#6f9a5a" />
            <circle cx="-12" cy="-2" r="8" fill="#d9435a" />
            <circle cx="12" cy="0" r="8" fill="#c8324a" />
            <circle cx="-14" cy="-5" r="2" fill="#fff" opacity=".7" />
            <circle cx="10" cy="-3" r="2" fill="#fff" opacity=".7" />
          </g>
        </>
      );
    case "kraft":
      return (
        <>
          <defs>
            <filter id={p("grain")}>
              <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" />
              <feColorMatrix values="0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .1  0 0 0 .22 0" />
              <feComposite in2="SourceGraphic" operator="in" />
            </filter>
          </defs>
          <path
            d="M6 4 L20 6 L34 3 L50 6 L66 2 L80 5 L95 3 L97 40 L94 80 L97 120 L94 160 L97 200 L94 240 L96 296 L80 293 L64 297 L48 294 L32 297 L18 294 L4 296 L6 250 L3 210 L6 170 L3 130 L6 90 L3 50Z"
            fill="#c49a6c"
          />
          <path
            d="M6 4 L20 6 L34 3 L50 6 L66 2 L80 5 L95 3 L97 40 L94 80 L97 120 L94 160 L97 200 L94 240 L96 296 L80 293 L64 297 L48 294 L32 297 L18 294 L4 296 L6 250 L3 210 L6 170 L3 130 L6 90 L3 50Z"
            fill="#000"
            filter={`url(#${p("grain")})`}
          />
          <line x1="20" y1="40" x2="80" y2="40" stroke="#8a6a44" strokeWidth=".6" strokeDasharray="2 3" />
          {/* wax seal */}
          <g transform="translate(50 256)">
            <path d="M-15 -2 C -16 -12 -6 -17 2 -16 C 12 -16 17 -7 15 2 C 14 11 6 16 -2 15 C -11 15 -17 8 -15 -2Z" fill="#9e2a2b" />
            <circle r="10" fill="#b23a3a" stroke="#7a1d1e" strokeWidth="1" />
            <path d="M0 -6 l1.7 4.2 4.5 .3 -3.5 2.9 1.1 4.4 -3.8 -2.4 -3.8 2.4 1.1 -4.4 -3.5 -2.9 4.5 -.3z" fill="#7a1d1e" />
          </g>
        </>
      );
    case "satin":
    default:
      return (
        <>
          <defs>
            <linearGradient id={p("silk")} x1="0" x2="1">
              <stop offset="0" stopColor={color} />
              <stop offset=".3" stopColor="#fff" stopOpacity=".35" />
              <stop offset=".5" stopColor={color} />
              <stop offset=".78" stopColor="#000" stopOpacity=".18" />
              <stop offset="1" stopColor={color} />
            </linearGradient>
          </defs>
          <path d="M22 0 H78 V272 L50 252 L22 272Z" fill={color} />
          <path d="M22 0 H78 V272 L50 252 L22 272Z" fill={`url(#${p("silk")})`} opacity=".8" />
          {/* woven texture */}
          <g stroke="#fff" strokeOpacity=".1" strokeWidth="1">
            {Array.from({ length: 28 }).map((_, i) => (
              <line key={i} x1="22" x2="78" y1={i * 9} y2={i * 9 + 3} />
            ))}
          </g>
          {/* metallic charm */}
          <g transform="translate(50 284)">
            <line x1="0" y1="-30" x2="0" y2="-8" stroke="#b8892f" strokeWidth="1.2" />
            <path d="M0 10 C -14 0 -12 -12 -4 -10 C -1 -9 0 -6 0 -5 C 0 -6 1 -9 4 -10 C 12 -12 14 0 0 10Z" fill="#e3c46f" stroke="#9a7228" strokeWidth="1" />
          </g>
        </>
      );
  }
}

/** Text area inside each design (in the 100×300 box), so words never sit on the decoration. */
const TEXT_BOX: Record<BookmarkDesignId, { top: number; bottom: number; side: number }> = {
  botanical: { top: 16, bottom: 150, side: 14 },
  library: { top: 118, bottom: 290, side: 44 },
  coquette: { top: 64, bottom: 262, side: 18 },
  celestial: { top: 74, bottom: 236, side: 16 },
  gingham: { top: 24, bottom: 220, side: 16 },
  kraft: { top: 50, bottom: 232, side: 14 },
  satin: { top: 14, bottom: 240, side: 26 },
};

/** A full bookmark card (vertical). Width sets the size; height is 3× width. */
export function BookmarkArt({ look, width, uid, className, style }: { look: BookmarkLook; width: number; uid: string; className?: string; style?: CSSProperties }) {
  const h = width * 3;
  const k = width / 100;
  const box = TEXT_BOX[look.designId];
  const font = BOOKMARK_FONTS.find((f) => f.id === look.font)?.css;
  const vertical = look.orientation === "vertical";
  const len = look.message.length || 1;
  const size = vertical ? Math.min(width * 0.3, ((box.bottom - box.top) * k * 1.6) / len) : Math.min(width * 0.2, Math.max(width * 0.11, (width * 1.5) / Math.sqrt(len * 4)));
  return (
    <div className={className} style={{ position: "relative", width, height: h, filter: "drop-shadow(0 4px 6px rgba(0,0,0,.25))", ...style }}>
      <svg width={width} height={h} viewBox="0 -16 100 316" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, overflow: "visible" }} aria-hidden>
        <Art id={look.designId} color={look.color} uid={uid} />
      </svg>
      {look.message && (
        <div
          style={{
            position: "absolute",
            left: box.side * k,
            right: box.side * k,
            top: (box.top + 16) * k * (300 / 316),
            bottom: (300 - box.bottom) * k,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          <span
            style={{
              fontFamily: font,
              fontSize: size,
              lineHeight: 1.15,
              textAlign: "center",
              writingMode: vertical ? "vertical-rl" : undefined,
              transform: vertical ? "rotate(180deg)" : undefined,
              wordBreak: "break-word",
              whiteSpace: vertical ? "nowrap" : "normal",
              ...INK_CSS[look.ink],
            }}
          >
            {look.message}
          </span>
        </div>
      )}
    </div>
  );
}

/** The little piece that peeks out of the book: the bookmark lying sideways, with its words. */
export function BookmarkTab({ look, uid, side, width = 96, height = 30 }: { look: BookmarkLook; uid: string; side: "left" | "right"; width?: number; height?: number }): ReactNode {
  const font = BOOKMARK_FONTS.find((f) => f.id === look.font)?.css;
  // A vertical card `height` wide and `width` tall, turned on its side.
  const cardW = height;
  return (
    <span className="relative block overflow-hidden" style={{ width, height, borderRadius: side === "right" ? "0 8px 8px 0" : "8px 0 0 8px" }}>
      <span
        className="absolute"
        style={{
          left: (width - cardW) / 2,
          top: (height - cardW * 3) / 2,
          transform: `rotate(${side === "right" ? -90 : 90}deg) scaleY(${width / (cardW * 3)})`,
        }}
      >
        <BookmarkArt look={{ ...look, message: "" }} width={cardW} uid={`t-${uid}`} style={{ filter: "none" }} />
      </span>
      <span
        className="relative flex h-full items-center truncate px-2"
        style={{ fontFamily: font, fontSize: 14, justifyContent: side === "right" ? "flex-start" : "flex-end", ...INK_CSS[look.ink] }}
      >
        {look.message}
      </span>
    </span>
  );
}

export const lookOf = (t: { name: string; color: string; designId?: BookmarkDesignId; font?: BookmarkFont; textColor?: BookmarkInk; orientation?: "vertical" | "horizontal" }): BookmarkLook => ({
  designId: t.designId ?? "satin",
  message: t.name,
  font: t.font ?? "serif",
  ink: t.textColor ?? (t.designId ? "espresso" : "cream"),
  orientation: t.orientation ?? "vertical",
  color: t.color,
});
