"use client";

import type { CSSProperties, ReactNode } from "react";
import { useGeometry } from "@/lib/book/geometry";
import type { CoverStyle, Foil } from "@/lib/diaries/look";

const svg = (body: string, w = 60, h = 60) =>
  `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`)}")`;

const FLORAL = svg(
  `<g opacity='.9'><circle cx='15' cy='15' r='3' fill='#ffe59a'/>${[0, 72, 144, 216, 288]
    .map((a) => `<ellipse cx='15' cy='9' rx='3.2' ry='5' fill='#fff6e6' transform='rotate(${a} 15 15)'/>`)
    .join("")}<circle cx='15' cy='15' r='2.4' fill='#f2b84b'/></g><g transform='translate(30 30)' opacity='.85'>${[0, 60, 120, 180, 240, 300]
    .map((a) => `<ellipse cx='15' cy='10' rx='2.6' ry='4.4' fill='#f6b8c8' transform='rotate(${a} 15 15)'/>`)
    .join("")}<circle cx='15' cy='15' r='2.2' fill='#e8798f'/></g><path d='M42 8 q3 4 0 8 M8 40 q4 2 6 7' stroke='#8fb59a' stroke-width='2' fill='none' stroke-linecap='round'/>`,
);

const DOTS = "radial-gradient(circle, rgba(255,255,255,.75) 2.2px, transparent 2.8px)";
const WEAVE =
  "repeating-linear-gradient(0deg, rgba(255,255,255,.06) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(0,0,0,.06) 0 1px, transparent 1px 3px)";

const SPARKLE = svg(
  `<path d='M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10 Z' fill='#fff' opacity='.9'/><circle cx='44' cy='40' r='1.8' fill='#fff'/><path d='M40 18 l1 4 l4 1 l-4 1 l-1 4 l-1 -4 l-4 -1 l4 -1 z' fill='#fff' opacity='.7'/>`,
);

const ORNAMENT = svg(
  `<path d='M4 4 h26 M4 4 v26 M10 10 h14 M10 10 v14' stroke='#d4af5f' stroke-width='2' fill='none'/><circle cx='10' cy='10' r='3' fill='#d4af5f'/><path d='M18 4 q4 6 0 12 M4 18 q6 4 12 0' stroke='#d4af5f' stroke-width='1.5' fill='none'/>`,
  40,
  40,
);

export function foilStyle(foil: Foil): CSSProperties {
  const grad = {
    gold: "linear-gradient(135deg, #f7e2a6 0%, #c79a4b 35%, #8a6526 55%, #f2d58d 75%, #c79a4b 100%)",
    silver: "linear-gradient(135deg, #ffffff 0%, #c9cbd6 35%, #8d90a0 55%, #f4f5fa 75%, #b9bccb 100%)",
    rose: "linear-gradient(135deg, #ffe0dc 0%, #e6a39a 35%, #b86e66 55%, #ffd6cf 75%, #d98f86 100%)",
    emboss: "",
  }[foil];
  if (foil === "emboss") {
    return {
      color: "color-mix(in oklab, var(--cover) 70%, black)",
      textShadow: "0 1px 0 rgba(255,255,255,.25), 0 -1px 0 rgba(0,0,0,.35)",
    };
  }
  return {
    backgroundImage: grad,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    color: "transparent",
    filter: "drop-shadow(0 1px 0 rgba(0,0,0,.45)) drop-shadow(0 -1px 0 rgba(255,255,255,.12))",
  };
}

function Title({
  title,
  owner,
  foil,
  font = "display",
  size = 50,
  sticker,
}: {
  title: string;
  owner?: string;
  foil: Foil;
  font?: "display" | "hand" | "heading";
  size?: number;
  /** Cute puffy white lettering instead of foil (pastel covers). */
  sticker?: boolean;
}) {
  const ff = font === "display" ? "font-display italic" : font === "hand" ? "font-hand" : "font-heading";
  const look: CSSProperties = sticker
    ? { color: "#fff", textShadow: "0 2px 0 color-mix(in oklab, var(--cover) 55%, #3b2a4a), 0 0 1px #3b2a4a, 0 4px 10px rgba(59,42,74,.25)" }
    : foilStyle(foil);
  return (
    <div className="text-center">
      <p className={`${ff} leading-none`} style={{ fontSize: size, ...look }}>
        {title}
      </p>
      {owner && (
        <p className="mt-4 font-heading text-[16px]" style={{ ...foilStyle(foil), filter: "none" }}>
          {owner}
        </p>
      )}
    </div>
  );
}

function Shell({ children, style, rounded = true }: { children?: ReactNode; style?: CSSProperties; rounded?: boolean }) {
  const g = useGeometry();
  return (
    <div
      className={`absolute inset-0 overflow-hidden ${rounded ? "rounded-l-[4px] rounded-r-[14px]" : "rounded-[3px]"}`}
      style={{
        width: g.W,
        height: g.H,
        backgroundColor: "var(--cover)",
        boxShadow: "inset 0 0 0 1px rgba(0,0,0,.25), inset -8px 0 18px rgba(0,0,0,.25), inset 10px 0 14px rgba(255,255,255,.05)",
        ...style,
      }}
    >
      {/* spine crease */}
      <div className="absolute inset-y-0 left-[22px] w-[3px]" style={{ background: "rgba(0,0,0,.2)", boxShadow: "1px 0 0 rgba(255,255,255,.08)" }} />
      {children}
    </div>
  );
}

/** The front cover, in one of eight styles. Colours come from --cover / --cover-accent. */
export function CoverFront({ title, owner, style = "leather", foil = "gold" }: { title: string; owner?: string; style?: CoverStyle; foil?: Foil }) {
  const g = useGeometry();
  const titleSize = Math.round(g.W * 0.115);
  switch (style) {
    case "kawaii":
      return (
        <Shell style={{ backgroundImage: `${DOTS}, var(--grain)`, backgroundSize: "26px 26px, auto" }}>
          <svg className="absolute left-1/2 top-[8%] -translate-x-1/2" width="96" height="56" viewBox="0 0 96 56" aria-hidden>
            <path d="M48 28 C30 6 8 8 10 26 C12 44 34 40 48 28 Z" fill="#f49ac1" stroke="#fff" strokeWidth="4" />
            <path d="M48 28 C66 6 88 8 86 26 C84 44 62 40 48 28 Z" fill="#f49ac1" stroke="#fff" strokeWidth="4" />
            <circle cx="48" cy="28" r="9" fill="#e8798f" stroke="#fff" strokeWidth="4" />
          </svg>
          <div className="absolute inset-x-0 top-[36%]">
            <Title title={title} owner={owner} foil={foil} font="hand" size={titleSize * 1.05} sticker />
          </div>
          <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 440 90" preserveAspectRatio="none" aria-hidden>
            <path d="M0 60 q30-40 70-10 q30-35 70 0 q35-40 80 0 q35-35 80 0 q35-40 70 0 q30-30 70 0 V90 H0 Z" fill="#fff" opacity=".85" />
          </svg>
        </Shell>
      );
    case "floral":
      return (
        <Shell style={{ backgroundImage: `${FLORAL}, ${WEAVE}`, backgroundSize: "60px 60px, auto" }}>
          <div
            className="absolute left-1/2 top-[30%] w-[62%] -translate-x-1/2 rounded-[6px] px-4 py-6"
            style={{ background: "#fbf6ea", boxShadow: "0 3px 8px rgba(0,0,0,.25)", outline: "2px dashed rgba(138,90,60,.45)", outlineOffset: -7 }}
          >
            <Title title={title} owner={owner} foil={foil === "emboss" ? "rose" : foil} font="heading" size={titleSize * 0.62} />
          </div>
        </Shell>
      );
    case "academia":
      return (
        <Shell style={{ backgroundImage: "var(--grain), var(--grain), radial-gradient(130% 100% at 30% 25%, color-mix(in oklab, var(--cover) 85%, white 10%), transparent 60%)" }}>
          <div className="absolute rounded-[4px]" style={{ inset: 22, border: "2px solid #d4af5f", boxShadow: "inset 0 0 0 5px transparent, inset 0 0 0 6px rgba(212,175,95,.6)" }} />
          {["0 0", "100% 0", "0 100%", "100% 100%"].map((p, i) => (
            <div
              key={i}
              className="absolute h-10 w-10"
              style={{ backgroundImage: ORNAMENT, left: i % 2 ? undefined : 28, right: i % 2 ? 28 : undefined, top: i < 2 ? 28 : undefined, bottom: i < 2 ? undefined : 28, transform: `scale(${i % 2 ? -1 : 1}, ${i < 2 ? 1 : -1})`, transformOrigin: p }}
            />
          ))}
          <div className="absolute inset-x-0 top-[36%]">
            <Title title={title} owner={owner} foil={foil} size={titleSize * 0.9} />
          </div>
        </Shell>
      );
    case "y2k":
      return (
        <Shell
          style={{
            backgroundImage: `${SPARKLE}, conic-gradient(from 210deg at 40% 40%, #ffb8f0, #b8a6ff, #9ff3ff, #d8ffb8, #ffe0a8, #ffb8f0)`,
            backgroundSize: "56px 56px, 180% 180%",
            animation: "holo 9s ease-in-out infinite alternate",
          }}
        >
          <div className="absolute inset-0" style={{ background: "linear-gradient(120deg, transparent 30%, rgba(255,255,255,.45) 45%, transparent 60%)", mixBlendMode: "soft-light" }} />
          <svg className="absolute right-[14%] top-[10%]" width="70" height="56" viewBox="0 0 70 56" aria-hidden>
            <path d="M35 28 C20 0 0 6 6 24 C10 36 26 34 35 28 C44 34 60 36 64 24 C70 6 50 0 35 28 Z" fill="#c9b3f0" stroke="#fff" strokeWidth="3" />
            <path d="M35 30 C26 44 14 52 18 42 M35 30 C44 44 56 52 52 42" stroke="#fff" strokeWidth="3" fill="#ffb8f0" />
          </svg>
          <div className="absolute inset-x-0 top-[38%]">
            <Title title={title} owner={owner} foil="silver" font="hand" size={titleSize * 1.05} sticker />
          </div>
        </Shell>
      );
    case "kraft":
      return (
        <Shell style={{ backgroundImage: "var(--grain), var(--grain), var(--grain)", backgroundColor: "var(--cover)" }} rounded={false}>
          {/* twine */}
          <div className="absolute inset-y-0 w-[3px]" style={{ left: "70%", background: "repeating-linear-gradient(170deg, #e9dcc0 0 4px, #b89b6c 4px 7px)" }} />
          <div className="absolute inset-x-0 h-[3px]" style={{ top: "64%", background: "repeating-linear-gradient(80deg, #e9dcc0 0 4px, #b89b6c 4px 7px)" }} />
          {/* tag */}
          <div
            className="absolute left-[16%] top-[26%] w-[52%] rotate-[-4deg] px-5 py-6"
            style={{ background: "#f3ead6", clipPath: "polygon(10% 0, 100% 0, 100% 100%, 10% 100%, 0 50%)", boxShadow: "0 3px 6px rgba(0,0,0,.2)" }}
          >
            <Title title={title} owner={owner} foil="emboss" font="heading" size={titleSize * 0.56} />
          </div>
        </Shell>
      );
    case "velvet":
      return (
        <Shell
          style={{
            backgroundImage:
              "radial-gradient(120% 80% at 30% 20%, rgba(255,255,255,.16), transparent 55%), radial-gradient(90% 70% at 80% 90%, rgba(0,0,0,.35), transparent 60%), var(--grain)",
          }}
        >
          <div className="absolute rounded-r-[10px]" style={{ inset: 20, border: "1.5px solid rgba(232,200,120,.75)" }} />
          <div className="absolute inset-x-0 top-[38%]">
            <Title title={title} owner={owner} foil={foil === "emboss" ? "gold" : foil} size={titleSize} />
          </div>
        </Shell>
      );
    case "linen":
      return (
        <Shell style={{ backgroundImage: `${WEAVE}, var(--grain)` }}>
          <div className="absolute inset-x-0 top-[40%]">
            <Title title={title} owner={owner} foil="emboss" font="display" size={titleSize * 0.85} />
          </div>
        </Shell>
      );
    case "leather":
    default:
      return (
        <Shell
          style={{
            backgroundImage: `var(--grain), var(--grain),
              radial-gradient(120% 90% at 35% 30%, color-mix(in oklab, var(--cover) 80%, white 14%), transparent 55%),
              radial-gradient(140% 120% at 70% 90%, var(--cover-shade), transparent 70%)`,
          }}
        >
          <div className="absolute rounded-r-[10px] rounded-l-[2px]" style={{ inset: 16, border: "2px dashed color-mix(in oklab, var(--cover-accent) 55%, transparent)" }} />
          <div className="absolute inset-x-0 top-[34%]">
            <Title title={title} owner={owner} foil={foil} size={titleSize * 1.05} />
            <div className="mx-auto mt-5 h-px w-28" style={{ background: "color-mix(in oklab, var(--cover-accent) 60%, transparent)" }} />
          </div>
        </Shell>
      );
  }
}
