/** Bookmark looks, inspired by the bookmarks people pin and make. */
export type BookmarkDesignId = "botanical" | "library" | "coquette" | "celestial" | "gingham" | "kraft" | "satin";
export type BookmarkFont = "hand" | "serif" | "typewriter";
export type BookmarkInk = "gold" | "espresso" | "rose" | "cream";

export const BOOKMARK_DESIGNS: { id: BookmarkDesignId; name: string; note: string; ink: BookmarkInk; font: BookmarkFont }[] = [
  { id: "botanical", name: "Pressed botanicals", note: "clear resin, wildflowers, gold leaf", ink: "espresso", font: "serif" },
  { id: "library", name: "Library due-date card", note: "stamped dates, braided tassel", ink: "espresso", font: "typewriter" },
  { id: "coquette", name: "Coquette ribbon & lace", note: "scallops, satin bow, lace", ink: "rose", font: "hand" },
  { id: "celestial", name: "Celestial tarot", note: "midnight navy, gold moons", ink: "gold", font: "serif" },
  { id: "gingham", name: "Gingham & cherry", note: "red check, stitched edge", ink: "espresso", font: "hand" },
  { id: "kraft", name: "Torn kraft & wax seal", note: "deckled kraft, tiny seal", ink: "cream", font: "typewriter" },
  { id: "satin", name: "Satin ribbon", note: "woven silk, metal charm", ink: "cream", font: "serif" },
];

export const BOOKMARK_FONTS: { id: BookmarkFont; label: string; css: string }[] = [
  { id: "hand", label: "handwriting", css: "var(--font-caveat), cursive" },
  { id: "serif", label: "serif", css: "var(--font-cormorant), var(--font-fraunces), Georgia, serif" },
  { id: "typewriter", label: "typewriter", css: "var(--font-courier-prime), var(--font-special-elite), monospace" },
];

export const BOOKMARK_INKS: { id: BookmarkInk; label: string; swatch: string }[] = [
  { id: "gold", label: "gold foil", swatch: "linear-gradient(135deg,#8a6420,#f7e2a6 45%,#b8892f 70%,#f3d98a)" },
  { id: "espresso", label: "espresso ink", swatch: "#3b2416" },
  { id: "rose", label: "rose", swatch: "#c9487a" },
  { id: "cream", label: "cream", swatch: "#fbf3e4" },
];

export const SATIN_COLORS = ["#b3283b", "#1f3a5f", "#2f5a3a", "#d9a5b3", "#c9b3f0", "#e7b85a", "#3b2a4a", "#f2e6cf"];
