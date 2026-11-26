import type { CSSProperties } from "react";
import { fontVar, themes, themeVars, type FontKey, type ThemeId } from "@/themes";
import type { DeskScene } from "@/themes/types";
import { geometryVars, makeGeometry, type DiarySize, type Geometry } from "@/lib/book/geometry";

export type CoverStyle =
  | "leather"
  | "kawaii"
  | "floral"
  | "academia"
  | "y2k"
  | "kraft"
  | "velvet"
  | "linen"
  | "gingham"
  | "checker"
  | "cherry"
  | "starry"
  | "marble"
  | "corduroy"
  | "denim"
  | "coquette";
export type PaperKind = "ruled" | "dotted" | "grid" | "blank";
export type PaperTint = "theme" | "cream" | "aged" | "white" | "pink" | "lilac" | "mint" | "sky";
export type Edge = "plain" | "deckled" | "gilded";
export type InkColor = "black" | "blue" | "brown" | "pink" | "purple" | "glitter";
export type Closure = "clasp" | "elastic" | "ribbon" | "padlock";
export type Foil = "gold" | "silver" | "rose" | "emboss";

/** Everything about a diary's look. Stored encrypted with the diary. */
export type DiaryLook = {
  theme: ThemeId;
  cover: CoverStyle;
  coverColor?: string;
  foil: Foil;
  title: string;
  owner?: string;
  size: DiarySize;
  paper: PaperKind;
  tint: PaperTint;
  edge: Edge;
  ink: InkColor;
  font: FontKey;
  ribbon: string;
  closure: Closure;
  /** Each new day starts on a fresh page (default on). */
  newDayNewPage?: boolean;
};

export const COVER_LABEL: Record<CoverStyle, string> = {
  leather: "Vintage leather",
  kawaii: "Pastel kawaii",
  floral: "Floral fabric",
  academia: "Dark academia",
  y2k: "Y2K glitter",
  kraft: "Kraft scrapbook",
  velvet: "Velvet & gold foil",
  linen: "Plain linen",
  gingham: "Gingham",
  checker: "Checkerboard",
  cherry: "Cherry print",
  starry: "Starry night",
  marble: "Rose marble",
  corduroy: "Corduroy",
  denim: "Denim & patch",
  coquette: "Coquette lace",
};

export const THEME_COVER: Record<ThemeId, CoverStyle> = {
  "vintage-leather": "leather",
  "pastel-dream": "kawaii",
  "dark-academia": "academia",
  "floral-garden": "floral",
  "y2k-glitter": "y2k",
  "scrapbook-kraft": "kraft",
};

const THEME_INK: Record<ThemeId, InkColor> = {
  "vintage-leather": "black",
  "pastel-dream": "purple",
  "dark-academia": "brown",
  "floral-garden": "blue",
  "y2k-glitter": "glitter",
  "scrapbook-kraft": "black",
};

const THEME_FOIL: Record<ThemeId, Foil> = {
  "vintage-leather": "gold",
  "pastel-dream": "silver",
  "dark-academia": "gold",
  "floral-garden": "rose",
  "y2k-glitter": "silver",
  "scrapbook-kraft": "emboss",
};

/** A full look from a theme's defaults. */
export function lookFromTheme(theme: ThemeId, keep?: Partial<DiaryLook>): DiaryLook {
  const t = themes[theme];
  return {
    theme,
    cover: THEME_COVER[theme],
    foil: THEME_FOIL[theme],
    title: "Dear Diary",
    size: "classic",
    paper: t.paper.kind,
    tint: "theme",
    edge: t.paper.edge,
    ink: THEME_INK[theme],
    font: t.fonts.hand,
    ribbon: t.ribbon,
    closure: t.closure,
    ...keep,
  };
}

export const TINTS: Record<Exclude<PaperTint, "theme">, { paper: string; shade: string; label: string }> = {
  cream: { paper: "#f4e9d4", shade: "#d9c6a2", label: "cream" },
  aged: { paper: "#e9d8b4", shade: "#c8ad7c", label: "aged" },
  white: { paper: "#fbfaf6", shade: "#e3e0d6", label: "white" },
  pink: { paper: "#fdeef2", shade: "#efcfd8", label: "pink" },
  lilac: { paper: "#f3eefc", shade: "#d9cdee", label: "lilac" },
  mint: { paper: "#eef8f1", shade: "#cfe5d6", label: "mint" },
  sky: { paper: "#eef5fc", shade: "#cfdfee", label: "sky" },
};

export const INKS: Record<InkColor, { color: string; label: string }> = {
  black: { color: "#23202a", label: "black" },
  blue: { color: "#23408e", label: "blue" },
  brown: { color: "#5a3a24", label: "brown" },
  pink: { color: "#c9487a", label: "pink" },
  purple: { color: "#6a3d9a", label: "purple" },
  glitter: { color: "#8a4fd8", label: "gel glitter" },
};

/** Sizes that make each handwriting font sit nicely on the ruling. */
const FONT_SCALE: Record<FontKey, number> = {
  casual: 0.78, // Caveat
  neat: 0.66, // Patrick Hand
  cursive: 0.53, // Homemade Apple (very wide)
  messy: 0.66, // Indie Flower
  marker: 0.6, // Kalam
  typewriter: 0.55, // Special Elite
};

export const FONT_LABEL: Record<FontKey, string> = {
  neat: "neat",
  cursive: "cursive",
  messy: "messy-cute",
  casual: "casual",
  marker: "marker",
  typewriter: "typewriter",
};

export type ResolvedLook = {
  look: DiaryLook;
  geometry: Geometry;
  vars: CSSProperties;
  scene: DeskScene;
};

export function resolveLook(look: DiaryLook): ResolvedLook {
  const theme = themes[look.theme] ?? themes["vintage-leather"];
  const geometry = makeGeometry(look.size, theme.paper.lineGap);
  const tint = look.tint !== "theme" ? TINTS[look.tint] : null;
  const ink = INKS[look.ink] ?? INKS.black;
  const vars = {
    ...themeVars(theme),
    ...geometryVars(geometry),
    ...(tint ? { "--paper": tint.paper, "--paper-shade": tint.shade } : {}),
    ...(look.coverColor ? { "--cover": look.coverColor, "--cover-shade": `color-mix(in oklab, ${look.coverColor} 60%, black)` } : {}),
    "--ink": ink.color,
    "--ribbon": look.ribbon,
    "--hand-font": fontVar[look.font],
    "--hand-size": `${Math.round(geometry.lineGap * FONT_SCALE[look.font])}px`,
  } as CSSProperties;
  return { look, geometry, vars, scene: theme.scene };
}
