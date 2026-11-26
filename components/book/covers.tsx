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


const CHERRY = svg(
  `<g transform='translate(10 8)'><path d='M8 4 q6 6 4 14 M8 4 q-6 8 -10 12' stroke='#4f7a3a' stroke-width='1.6' fill='none'/><path d='M8 4 q4 -3 9 -1 q-4 3 -9 1z' fill='#6f9a5a'/><circle cx='12' cy='20' r='5' fill='#d9435a'/><circle cx='-2' cy='18' r='5' fill='#c8324a'/><circle cx='10.5' cy='18.5' r='1.4' fill='#fff' opacity='.7'/><circle cx='-3.5' cy='16.5' r='1.4' fill='#fff' opacity='.7'/></g><g transform='translate(42 40) rotate(20)'><circle cx='0' cy='6' r='4.5' fill='#d9435a'/><circle cx='9' cy='7' r='4.5' fill='#c8324a'/><path d='M0 2 q2 -8 6 -9 M9 3 q-1 -8 -3 -10' stroke='#4f7a3a' stroke-width='1.4' fill='none'/></g>`,
  60,
  60,
);

const STARS = svg(
  `<path d='M10 4 l1.6 4.4 4.4 1.6 -4.4 1.6 -1.6 4.4 -1.6 -4.4 -4.4 -1.6 4.4 -1.6z' fill='#f7e2a6'/><circle cx='40' cy='12' r='1.2' fill='#fff'/><circle cx='28' cy='44' r='1.6' fill='#f7e2a6'/><circle cx='52' cy='34' r='1' fill='#fff'/><path d='M46 50 l1 2.6 2.6 1 -2.6 1 -1 2.6 -1 -2.6 -2.6 -1 2.6 -1z' fill='#fff' opacity='.85'/><circle cx='8' cy='38' r='.9' fill='#fff'/>`,
  60,
  60,
);

const GINGHAM =
  "repeating-linear-gradient(0deg, rgba(255,255,255,.55) 0 14px, transparent 14px 28px), repeating-linear-gradient(90deg, rgba(255,255,255,.55) 0 14px, transparent 14px 28px)";
const CHECKER = "conic-gradient(rgba(255,255,255,.7) 25%, transparent 0 50%, rgba(255,255,255,.7) 0 75%, transparent 0)";
const CORDUROY = "repeating-linear-gradient(90deg, rgba(255,255,255,.12) 0 3px, rgba(0,0,0,.12) 3px 6px)";
const DENIM =
  "repeating-linear-gradient(45deg, rgba(255,255,255,.07) 0 2px, transparent 2px 4px), repeating-linear-gradient(-45deg, rgba(0,0,0,.12) 0 1px, transparent 1px 3px)";
const MARBLE =
  "radial-gradient(120% 40% at 20% 30%, rgba(255,255,255,.7), transparent 60%), linear-gradient(115deg, transparent 30%, rgba(150,110,120,.35) 31%, transparent 33%, transparent 55%, rgba(200,170,175,.45) 56%, transparent 58%), linear-gradient(160deg, transparent 60%, rgba(150,110,120,.3) 61%, transparent 62.5%), radial-gradient(90% 60% at 80% 80%, rgba(255,255,255,.55), transparent 60%)";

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
    case "gingham":
      return (
        <Shell style={{ backgroundImage: `${GINGHAM}, var(--grain)`, backgroundSize: "28px 28px, auto" }}>
          <div className="absolute left-1/2 top-[34%] w-[64%] -translate-x-1/2 rounded-[10px] bg-[#fffaf3] px-4 py-5 shadow-[0_3px_8px_rgba(0,0,0,.2)]" style={{ outline: "2px dashed color-mix(in oklab, var(--cover) 70%, black)", outlineOffset: -7 }}>
            <Title title={title} owner={owner} foil="emboss" font="hand" size={titleSize * 0.78} />
          </div>
        </Shell>
      );
    case "checker":
      return (
        <Shell style={{ backgroundImage: `${CHECKER}, var(--grain)`, backgroundSize: "56px 56px, auto" }}>
          <div className="absolute inset-x-0 top-[38%]">
            <Title title={title} owner={owner} foil="silver" font="hand" size={titleSize * 1.05} sticker />
          </div>
        </Shell>
      );
    case "cherry":
      return (
        <Shell style={{ backgroundImage: `${CHERRY}, var(--grain)`, backgroundSize: "60px 60px, auto" }}>
          <div className="absolute left-1/2 top-[34%] w-[62%] -translate-x-1/2 rounded-full bg-[#fffaf3] px-4 py-6 shadow-[0_3px_8px_rgba(0,0,0,.2)]">
            <Title title={title} owner={owner} foil="emboss" font="hand" size={titleSize * 0.78} />
          </div>
        </Shell>
      );
    case "starry":
      return (
        <Shell style={{ backgroundImage: `${STARS}, radial-gradient(120% 80% at 30% 20%, rgba(255,255,255,.12), transparent 60%), var(--grain)`, backgroundSize: "60px 60px, auto, auto" }}>
          <svg className="absolute right-[14%] top-[10%]" width="70" height="70" viewBox="0 0 70 70" aria-hidden>
            <path d="M45 8 A28 28 0 1 0 62 46 A22 22 0 1 1 45 8 Z" fill="#f7e2a6" />
          </svg>
          <div className="absolute inset-x-0 top-[40%]">
            <Title title={title} owner={owner} foil={foil === "emboss" ? "silver" : foil} size={titleSize} />
          </div>
        </Shell>
      );
    case "marble":
      return (
        <Shell style={{ backgroundImage: `${MARBLE}, var(--grain)` }}>
          <div className="absolute rounded-r-[10px]" style={{ inset: 22, border: "1.5px solid rgba(201,154,75,.8)" }} />
          <div className="absolute inset-x-0 top-[38%]">
            <Title title={title} owner={owner} foil={foil === "emboss" ? "gold" : foil} size={titleSize} />
          </div>
        </Shell>
      );
    case "corduroy":
      return (
        <Shell style={{ backgroundImage: `${CORDUROY}, var(--grain)` }}>
          <div className="absolute left-1/2 top-[36%] -translate-x-1/2 rounded-md px-5 py-3" style={{ background: "color-mix(in oklab, var(--cover) 70%, black)", boxShadow: "inset 0 0 0 2px rgba(255,255,255,.15)" }}>
            <Title title={title} owner={owner} foil={foil === "emboss" ? "gold" : foil} font="heading" size={titleSize * 0.6} />
          </div>
        </Shell>
      );
    case "denim":
      return (
        <Shell style={{ backgroundImage: `${DENIM}, var(--grain)` }}>
          <div className="absolute rounded-r-[10px]" style={{ inset: 14, border: "2px dashed #e7b85a" }} />
          <div className="absolute left-1/2 top-[34%] w-[58%] -translate-x-1/2 rotate-[-3deg] rounded-[8px] bg-[#c9a77a] px-4 py-5 shadow-[0_3px_6px_rgba(0,0,0,.3)]" style={{ outline: "2px dashed #7a5a34", outlineOffset: -6 }}>
            <Title title={title} owner={owner} foil="emboss" font="heading" size={titleSize * 0.56} />
          </div>
        </Shell>
      );
    case "coquette":
      return (
        <Shell style={{ backgroundImage: "radial-gradient(circle at 50% 50%, rgba(255,255,255,.35) 1.2px, transparent 1.6px), var(--grain)", backgroundSize: "14px 14px, auto" }}>
          {/* lace edge */}
          <div className="absolute inset-y-0 right-0 w-[26px]" style={{ backgroundImage: "radial-gradient(circle at 0 50%, transparent 7px, #fff 7.5px, #fff 9px, transparent 9.5px)", backgroundSize: "26px 20px", opacity: 0.9 }} />
          <svg className="absolute left-1/2 top-[12%] -translate-x-1/2" width="120" height="70" viewBox="0 0 120 70" aria-hidden>
            <path d="M60 34 C38 6 10 10 14 30 C18 46 42 44 60 34 Z" fill="#fff" stroke="#f4c6d2" strokeWidth="3" />
            <path d="M60 34 C82 6 110 10 106 30 C102 46 78 44 60 34 Z" fill="#fff" stroke="#f4c6d2" strokeWidth="3" />
            <path d="M56 38 L40 68 M64 38 L80 68" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
            <circle cx="60" cy="34" r="8" fill="#fff" stroke="#f4c6d2" strokeWidth="3" />
          </svg>
          <div className="absolute inset-x-6 top-[66%] flex justify-center gap-1.5" aria-hidden>
            {Array.from({ length: 11 }).map((_, i) => (
              <span key={i} className="h-3 w-3 rounded-full" style={{ background: "radial-gradient(circle at 35% 30%, #fff, #efe6e0 60%, #d6c8c0)" }} />
            ))}
          </div>
          <div className="absolute inset-x-0 top-[40%]">
            <Title title={title} owner={owner} foil={foil} font="hand" size={titleSize * 1.05} sticker />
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
