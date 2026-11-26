import type { CSSProperties } from "react";
import type { FontKey, Theme, ThemeId } from "./types";

export type { Theme, ThemeId, FontKey } from "./types";

const vintageLeather: Theme = {
  id: "vintage-leather",
  name: "Vintage Leather",
  tagline: "brown leather, brass clasp, a wooden desk that's seen things",
  colors: {
    room: "#1c130d",
    roomGlow: "#f2b866",
    cover: "#6b3f24",
    coverShade: "#3f2314",
    coverAccent: "#c79a4b",
    paper: "#f4e9d4",
    paperShade: "#d9c6a2",
    rule: "rgba(120, 150, 190, 0.38)",
    margin: "rgba(196, 84, 84, 0.45)",
    ink: "#2a2140",
    inkSoft: "#6e5a4a",
    accent: "#8c4a2b",
    accentInk: "#fbf3e4",
  },
  paper: { kind: "ruled", lineGap: 32, edge: "deckled" },
  fonts: { hand: "casual", heading: "cursive" },
  scene: "wood-desk",
  ribbon: "#8e1f2b",
  closure: "clasp",
  stickerPacks: ["pressed-flowers", "moons", "stars"],
  sounds: { open: "leather-creak", turn: "paper-turn" },
};

const pastelDream: Theme = {
  id: "pastel-dream",
  name: "Pastel Dream",
  tagline: "lilac covers, dotted pages, fairy lights over the bed",
  colors: {
    room: "#2b2238",
    roomGlow: "#ffd1ec",
    cover: "#c9b3f0",
    coverShade: "#9b84c9",
    coverAccent: "#ffffff",
    paper: "#fff6fb",
    paperShade: "#ecd8e6",
    rule: "rgba(190, 140, 200, 0.45)",
    margin: "rgba(255, 140, 190, 0.4)",
    ink: "#6a3d8f",
    inkSoft: "#a07cb8",
    accent: "#f49ac1",
    accentInk: "#3b1d4a",
  },
  paper: { kind: "dotted", lineGap: 30, edge: "plain" },
  fonts: { hand: "neat", heading: "messy" },
  scene: "bedsheet",
  ribbon: "#f7a8c8",
  closure: "ribbon-tie",
  stickerPacks: ["bows", "clouds", "hearts"],
  sounds: { open: "soft-rustle", turn: "paper-turn-soft" },
};

const darkAcademia: Theme = {
  id: "dark-academia",
  name: "Dark Academia",
  tagline: "deep green, gold foil, candlelight and too many thoughts",
  colors: {
    room: "#0f1410",
    roomGlow: "#ffb45c",
    cover: "#1f3a2e",
    coverShade: "#11221a",
    coverAccent: "#d4af5f",
    paper: "#eee3c8",
    paperShade: "#cdbd96",
    rule: "rgba(80, 70, 50, 0.28)",
    margin: "rgba(120, 30, 40, 0.4)",
    ink: "#2b1a12",
    inkSoft: "#5c4a3a",
    accent: "#6d1f2a",
    accentInk: "#f3e6c8",
  },
  paper: { kind: "ruled", lineGap: 32, edge: "gilded" },
  fonts: { hand: "cursive", heading: "typewriter" },
  scene: "candle-desk",
  ribbon: "#6d1f2a",
  closure: "padlock",
  stickerPacks: ["moons", "pressed-flowers"],
  sounds: { open: "leather-creak", turn: "paper-turn", ambient: "candle" },
};

const floralGarden: Theme = {
  id: "floral-garden",
  name: "Floral Garden",
  tagline: "a fabric cover, pressed flowers, plants on the windowsill",
  colors: {
    room: "#1d2620",
    roomGlow: "#fff2c9",
    cover: "#e7b9a8",
    coverShade: "#b98473",
    coverAccent: "#6f8f5a",
    paper: "#fbf7ec",
    paperShade: "#e4dcc5",
    rule: "rgba(110, 150, 110, 0.35)",
    margin: "rgba(220, 120, 110, 0.4)",
    ink: "#344a2f",
    inkSoft: "#7d8f6d",
    accent: "#d9826f",
    accentInk: "#fffaf2",
  },
  paper: { kind: "ruled", lineGap: 30, edge: "deckled" },
  fonts: { hand: "marker", heading: "cursive" },
  scene: "windowsill",
  ribbon: "#6f8f5a",
  closure: "elastic",
  stickerPacks: ["pressed-flowers", "butterflies", "cherries"],
  sounds: { open: "soft-rustle", turn: "paper-turn-soft", ambient: "birds" },
};

const y2kGlitter: Theme = {
  id: "y2k-glitter",
  name: "Y2K Glitter",
  tagline: "holographic cover, gel pens, butterfly clips",
  colors: {
    room: "#1a1030",
    roomGlow: "#9ff3ff",
    cover: "#b8a6ff",
    coverShade: "#7a64d6",
    coverAccent: "#ff8ae2",
    paper: "#fdfbff",
    paperShade: "#e3dcf5",
    rule: "rgba(130, 120, 255, 0.35)",
    margin: "rgba(255, 110, 200, 0.45)",
    ink: "#d43bb0",
    inkSoft: "#8a72d6",
    accent: "#ff6fcf",
    accentInk: "#2a0e3a",
  },
  paper: { kind: "grid", lineGap: 28, edge: "plain" },
  fonts: { hand: "messy", heading: "marker" },
  scene: "y2k-desk",
  ribbon: "#7ee8fa",
  closure: "padlock",
  stickerPacks: ["butterflies", "stars", "hearts"],
  sounds: { open: "sparkle", turn: "paper-turn-soft" },
};

const scrapbookKraft: Theme = {
  id: "scrapbook-kraft",
  name: "Scrapbook Kraft",
  tagline: "kraft paper, washi tape, polaroids and twine",
  colors: {
    room: "#1e1912",
    roomGlow: "#ffd9a0",
    cover: "#b48a5a",
    coverShade: "#82603a",
    coverAccent: "#f2e6cf",
    paper: "#e9dcc0",
    paperShade: "#cbb891",
    rule: "rgba(90, 70, 40, 0.25)",
    margin: "rgba(90, 70, 40, 0.0)",
    ink: "#2e2a26",
    inkSoft: "#6b5b45",
    accent: "#3e6b73",
    accentInk: "#f5efe2",
  },
  paper: { kind: "blank", lineGap: 32, edge: "deckled" },
  fonts: { hand: "typewriter", heading: "marker" },
  scene: "craft-table",
  ribbon: "#c9b48f",
  closure: "ribbon-tie",
  stickerPacks: ["cats", "cherries", "stars"],
  sounds: { open: "paper-rustle", turn: "paper-turn" },
};

export const themes: Record<ThemeId, Theme> = {
  "vintage-leather": vintageLeather,
  "pastel-dream": pastelDream,
  "dark-academia": darkAcademia,
  "floral-garden": floralGarden,
  "y2k-glitter": y2kGlitter,
  "scrapbook-kraft": scrapbookKraft,
};

export const defaultThemeId: ThemeId = "vintage-leather";

/** CSS variable each handwriting font is exposed under (set in app/fonts.ts). */
export const fontVar: Record<FontKey, string> = {
  neat: "var(--font-patrick-hand)",
  cursive: "var(--font-homemade-apple)",
  messy: "var(--font-indie-flower)",
  casual: "var(--font-caveat)",
  marker: "var(--font-kalam)",
  typewriter: "var(--font-special-elite)",
};

/** Turn a theme into CSS custom properties. Tailwind reads these (globals.css). */
export function themeVars(theme: Theme): CSSProperties {
  const c = theme.colors;
  return {
    "--room": c.room,
    "--room-glow": c.roomGlow,
    "--cover": c.cover,
    "--cover-shade": c.coverShade,
    "--cover-accent": c.coverAccent,
    "--paper": c.paper,
    "--paper-shade": c.paperShade,
    "--rule": c.rule,
    "--margin": c.margin,
    "--ink": c.ink,
    "--ink-soft": c.inkSoft,
    "--accent": c.accent,
    "--accent-ink": c.accentInk,
    "--ribbon": theme.ribbon,
    "--line-gap": `${theme.paper.lineGap}px`,
    "--hand-font": fontVar[theme.fonts.hand],
    "--heading-font": fontVar[theme.fonts.heading],
  } as CSSProperties;
}
