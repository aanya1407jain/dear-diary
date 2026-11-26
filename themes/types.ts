/**
 * A theme is pure config: colours, paper, fonts, scene and asset names.
 * Adding a theme = add one file here + its assets under /public. Nothing else.
 */

export type FontKey =
  | "neat" // Patrick Hand
  | "cursive" // Homemade Apple
  | "messy" // Indie Flower
  | "casual" // Caveat
  | "marker" // Kalam
  | "typewriter"; // Special Elite

export type PaperKind = "ruled" | "dotted" | "grid" | "blank";

export type DeskScene = "wood-desk" | "bedsheet" | "candle-desk" | "windowsill" | "y2k-desk" | "craft-table";

export type ThemeId =
  | "vintage-leather"
  | "pastel-dream"
  | "dark-academia"
  | "floral-garden"
  | "y2k-glitter"
  | "scrapbook-kraft";

export interface Theme {
  id: ThemeId;
  name: string;
  tagline: string;
  colors: {
    /** Room / desk surface behind everything. */
    room: string;
    roomGlow: string;
    cover: string;
    coverShade: string;
    coverAccent: string; // foil, clasp metal, stitching
    paper: string;
    paperShade: string; // gutter / page-edge shadow
    rule: string; // ruled-line colour
    margin: string; // margin line colour
    ink: string; // default pen
    inkSoft: string; // dates, page numbers, hints
    accent: string; // buttons, ribbon
    accentInk: string; // text on accent
  };
  paper: {
    kind: PaperKind;
    /** Distance between ruled lines in px at 1x. Text line-height locks to it. */
    lineGap: number;
    edge: "plain" | "deckled" | "gilded";
  };
  fonts: {
    /** Handwriting used for diary text by default. */
    hand: FontKey;
    /** Handwriting used for dates/headings. */
    heading: FontKey;
  };
  scene: DeskScene;
  ribbon: string;
  closure: "clasp" | "elastic" | "ribbon-tie" | "padlock";
  stickerPacks: string[];
  sounds: { open: string; turn: string; ambient?: string };
}
