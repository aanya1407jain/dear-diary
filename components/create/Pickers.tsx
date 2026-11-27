"use client";

import type { CSSProperties, ReactNode } from "react";
import { CoverFront } from "@/components/book/covers";
import { resolveLook, type Closure, type CoverStyle, type DiaryLook, type Foil, type PaperKind } from "@/lib/diaries/look";
import { presetMatches, type Preset } from "@/lib/diaries/presets";

/** A front cover rendered at a tiny scale (the real cover is 440×624). */
export function MiniCover({ cover, foil, title = "", vars, scale }: { cover: CoverStyle; foil: Foil; title?: string; vars?: CSSProperties; scale: number }) {
  return (
    <span className="block overflow-hidden rounded-[3px] shadow-[1px_2px_3px_rgba(0,0,0,0.25)]" style={{ width: 440 * scale, height: 624 * scale, ...vars }}>
      <span
        className="block"
        style={{
          width: 440,
          height: 624,
          transform: `scale(${scale})`,
          transformOrigin: "0 0",
          position: "relative",
        }}
      >
        <CoverFront title={title} style={cover} foil={foil} />
      </span>
    </span>
  );
}

/** A selectable visual chip: drawing on top, label underneath. */
export function SwatchButton({
  selected,
  onClick,
  label,
  children,
  className = "",
}: {
  selected: boolean;
  onClick: () => void;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      title={label}
      className={`group flex flex-col items-center gap-1 rounded-xl p-1.5 text-center outline-none transition focus-visible:ring-2 focus-visible:ring-ink/60 ${
        selected ? "bg-accent/10 ring-2 ring-accent" : "ring-1 ring-ink/10 hover:ring-ink/30"
      } ${className}`}
    >
      {children}
      <span className={`font-hand text-[15px] leading-4 ${selected ? "text-ink" : "text-ink-soft group-hover:text-ink"}`}>{label}</span>
    </button>
  );
}

export function CoverStylePicker({
  value,
  options,
  label,
  look,
  onChange,
}: {
  value: CoverStyle;
  options: CoverStyle[];
  label: (c: CoverStyle) => string;
  look: DiaryLook;
  onChange: (c: CoverStyle) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {options.map((c) => (
        <SwatchButton key={c} selected={value === c} onClick={() => onChange(c)} label={label(c)}>
          <MiniCover cover={c} foil={look.foil} scale={0.1} />
        </SwatchButton>
      ))}
    </div>
  );
}

const GAP = 7;
export function paperPattern(kind: PaperKind, gap = GAP): CSSProperties {
  const line = `transparent 0, transparent ${gap - 1}px, var(--rule) ${gap - 1}px, var(--rule) ${gap}px`;
  switch (kind) {
    case "ruled":
      return {
        backgroundImage: `repeating-linear-gradient(to bottom, ${line})`,
      };
    case "grid":
      return {
        backgroundImage: `repeating-linear-gradient(to bottom, ${line}), repeating-linear-gradient(to right, ${line})`,
      };
    case "dotted":
      return {
        backgroundImage: `radial-gradient(circle at ${gap / 2}px ${gap / 2}px, var(--rule) 0.9px, transparent 1.3px)`,
        backgroundSize: `${gap}px ${gap}px`,
      };
    default:
      return {};
  }
}

export function PaperPicker({ value, onChange }: { value: PaperKind; onChange: (p: PaperKind) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {(["ruled", "dotted", "grid", "blank"] as PaperKind[]).map((k) => (
        <SwatchButton key={k} selected={value === k} onClick={() => onChange(k)} label={k}>
          <span
            className="block h-14 w-11 rounded-[2px_4px_4px_2px]"
            style={{
              backgroundColor: "var(--paper)",
              boxShadow: "inset 0 0 0 1px var(--paper-shade), 1px 2px 3px rgba(0,0,0,.15)",
              ...paperPattern(k),
            }}
          />
        </SwatchButton>
      ))}
    </div>
  );
}

/** Ribbon bookmark colours: a little ribbon tail with a V-notch. */
export function RibbonPicker({ value, colors, onChange }: { value: string; colors: string[]; onChange: (c: string) => void }) {
  const isOn = (c: string) => value.toLowerCase() === c.toLowerCase();
  return (
    <div className="flex flex-wrap items-end gap-1.5">
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          aria-label={`ribbon colour ${c}`}
          aria-pressed={isOn(c)}
          className={`grid h-14 w-9 place-items-center rounded-lg outline-none transition focus-visible:ring-2 focus-visible:ring-ink/60 ${isOn(c) ? "bg-accent/10 ring-2 ring-accent" : "ring-1 ring-ink/10 hover:ring-ink/30"}`}
        >
          <RibbonShape color={c} />
        </button>
      ))}
      <label
        className="relative grid h-14 w-9 cursor-pointer place-items-center overflow-hidden rounded-lg ring-1 ring-ink/10 hover:ring-ink/30"
        title="pick any colour"
      >
        <RibbonShape color="url(#rainbow)" rainbow />
        <input
          type="color"
          className="absolute inset-0 opacity-0"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Pick any ribbon colour"
        />
      </label>
    </div>
  );
}

function RibbonShape({ color, rainbow }: { color: string; rainbow?: boolean }) {
  return (
    <svg width="16" height="42" viewBox="0 0 16 42" aria-hidden>
      {rainbow && (
        <defs>
          <linearGradient id="rainbow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff5f6d" />
            <stop offset=".25" stopColor="#ffc371" />
            <stop offset=".5" stopColor="#7ee8a8" />
            <stop offset=".75" stopColor="#6fa8ff" />
            <stop offset="1" stopColor="#c86bfa" />
          </linearGradient>
        </defs>
      )}
      <path d="M2 0 H14 V41 L8 34 L2 41 Z" fill={color} stroke="rgba(0,0,0,.25)" strokeWidth="0.8" />
      <path d="M4.5 0 V36" stroke="rgba(255,255,255,.35)" strokeWidth="1" />
    </svg>
  );
}

const CLOSURE_LABEL: Record<Closure, string> = {
  clasp: "brass clasp",
  elastic: "elastic band",
  ribbon: "ribbon tie",
  padlock: "tiny padlock",
};

export function ClosurePicker({ value, onChange }: { value: Closure; onChange: (c: Closure) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {(["clasp", "elastic", "ribbon", "padlock"] as Closure[]).map((c) => (
        <SwatchButton key={c} selected={value === c} onClick={() => onChange(c)} label={CLOSURE_LABEL[c]}>
          <ClosureIcon kind={c} />
        </SwatchButton>
      ))}
    </div>
  );
}

/** A tiny book with its closure drawn on (uses the current cover + ribbon colours). */
function ClosureIcon({ kind }: { kind: Closure }) {
  const brass = "#c79a4b";
  return (
    <svg width="48" height="52" viewBox="0 0 48 52" aria-hidden>
      <rect x="6" y="4" width="34" height="44" rx="3" fill="var(--cover)" stroke="rgba(0,0,0,.3)" strokeWidth="1" />
      <rect x="9" y="4" width="2" height="44" fill="rgba(0,0,0,.18)" />
      {kind === "clasp" && (
        <g>
          <rect x="30" y="20" width="16" height="10" rx="2" fill="#6b3f24" stroke="rgba(0,0,0,.35)" strokeWidth=".8" />
          <rect x="33" y="21.5" width="9" height="7" rx="1.5" fill={brass} stroke="#8a6526" strokeWidth=".8" />
          <circle cx="37.5" cy="25" r="1.6" fill="#f7e2a6" />
        </g>
      )}
      {kind === "elastic" && (
        <g>
          <rect x="30.5" y="2" width="5" height="48" rx="1" fill="#2a2622" stroke="rgba(255,255,255,.7)" strokeWidth="1" />
          <rect x="31.8" y="2" width="1" height="48" fill="rgba(255,255,255,.25)" />
        </g>
      )}
      {kind === "ribbon" && (
        <g fill="var(--ribbon)" stroke="rgba(0,0,0,.3)" strokeWidth=".8">
          <rect x="6" y="23" width="40" height="4" />
          <path d="M40 25 C34 15 28 18 34 25 C28 32 34 35 40 25 Z" />
          <path d="M40 25 C46 15 50 20 44 25 C50 30 46 35 40 25 Z" />
          <path d="M39 26 L36 38 L39 36 L41 39 L41 26 Z" />
          <circle cx="40" cy="25" r="2" />
        </g>
      )}
      {kind === "padlock" && (
        <g>
          <rect x="28" y="23" width="18" height="4" fill="#6b3f24" />
          <path d="M33 26 V21 a4.5 4.5 0 0 1 9 0 V26" fill="none" stroke="#9aa0ad" strokeWidth="2.2" />
          <rect x="31" y="25" width="13" height="12" rx="2" fill={brass} stroke="#8a6526" strokeWidth=".8" />
          <circle cx="37.5" cy="30" r="1.5" fill="#3a2a14" />
          <rect x="37" y="30" width="1" height="4" fill="#3a2a14" />
        </g>
      )}
    </svg>
  );
}

/** One-click coordinated looks, shown as a compact horizontal row. */
export function PresetRow({ presets, look, onApply }: { presets: Preset[]; look: DiaryLook; onApply: (p: Preset) => void }) {
  return (
    <div>
      <p className="font-hand text-base leading-5 text-ink-soft">quick presets</p>
      <div className="grid grid-cols-2 gap-1.5 pb-1 pt-1 sm:grid-cols-3" role="group" aria-label="Quick presets">
        {presets.map((p) => {
          const on = presetMatches(look, p);
          const vars = resolveLook(p.look).vars;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onApply(p)}
              aria-pressed={on}
              title={`Apply the ${p.name} look`}
              className={`flex min-w-0 items-center gap-1.5 rounded-lg py-1 pl-1 pr-1.5 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-ink/60 ${
                on ? "bg-accent/10 ring-2 ring-accent" : "ring-1 ring-ink/10 hover:ring-ink/30"
              }`}
            >
              <MiniCover cover={p.look.cover} foil={p.look.foil} vars={vars} scale={0.05} />
              <span className="min-w-0 font-hand text-[15px] leading-[15px] text-ink">{p.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
