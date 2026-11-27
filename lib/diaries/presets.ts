import { lookFromTheme, type DiaryLook } from "./look";

/**
 * Quick presets: one-click, fully coordinated looks (cover, colour, foil,
 * paper, tint, ink, ribbon, closure). Applying one keeps the diary's title,
 * owner name and size; every field stays editable afterwards.
 */
export type Preset = { id: string; name: string; look: DiaryLook };

const p = (id: string, name: string, theme: DiaryLook["theme"], extra: Partial<DiaryLook>): Preset => ({
  id,
  name,
  look: lookFromTheme(theme, extra),
});

export const PRESETS: Preset[] = [
  p("coquette-cottage", "Coquette Cottage", "pastel-dream", {
    cover: "coquette",
    coverColor: "#f6c9d6",
    foil: "rose",
    paper: "ruled",
    tint: "pink",
    edge: "deckled",
    ink: "pink",
    font: "cursive",
    ribbon: "#f7a8c8",
    closure: "ribbon",
  }),
  p("dark-academia", "Dark Academia", "dark-academia", {
    cover: "academia",
    coverColor: "#1f3a2e",
    foil: "gold",
    paper: "ruled",
    tint: "aged",
    edge: "gilded",
    ink: "brown",
    font: "typewriter",
    ribbon: "#6d1f2a",
    closure: "padlock",
  }),
  p("y2k-glitter", "Y2K Glitter", "y2k-glitter", {
    cover: "y2k",
    coverColor: "#c9b3f0",
    foil: "silver",
    paper: "grid",
    tint: "lilac",
    edge: "plain",
    ink: "glitter",
    font: "messy",
    ribbon: "#7ee8fa",
    closure: "padlock",
  }),
  p("minimalist-linen", "Minimalist Linen", "vintage-leather", {
    cover: "linen",
    coverColor: "#e9e2d3",
    foil: "emboss",
    paper: "dotted",
    tint: "white",
    edge: "plain",
    ink: "black",
    font: "neat",
    ribbon: "#3b2a4a",
    closure: "elastic",
  }),
  p("starry-night", "Starry Night", "dark-academia", {
    cover: "starry",
    coverColor: "#1d2550",
    foil: "silver",
    paper: "blank",
    tint: "sky",
    edge: "gilded",
    ink: "blue",
    font: "cursive",
    ribbon: "#c9b3f0",
    closure: "clasp",
  }),
  p("cherry-picnic", "Cherry Picnic", "scrapbook-kraft", {
    cover: "cherry",
    coverColor: "#fbf1de",
    foil: "rose",
    paper: "ruled",
    tint: "cream",
    edge: "deckled",
    ink: "brown",
    font: "casual",
    ribbon: "#d9435a",
    closure: "elastic",
  }),
];

/** The look fields a preset controls (used to tell which preset is active). */
export const PRESET_KEYS = [
  "theme",
  "cover",
  "coverColor",
  "foil",
  "paper",
  "tint",
  "edge",
  "ink",
  "font",
  "ribbon",
  "closure",
] as const satisfies readonly (keyof DiaryLook)[];

/** Apply a preset on top of the current look, keeping title, owner, size and page-flow preference. */
export function applyPreset(current: DiaryLook, preset: Preset): DiaryLook {
  return {
    ...preset.look,
    title: current.title,
    owner: current.owner,
    size: current.size,
    newDayNewPage: current.newDayNewPage,
  };
}

export function presetMatches(look: DiaryLook, preset: Preset): boolean {
  return PRESET_KEYS.every((k) => (look[k] ?? "") === (preset.look[k] ?? ""));
}
