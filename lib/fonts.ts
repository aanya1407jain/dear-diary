/**
 * Every font you can pick for words (writing, stickers-text, bookmarks), in
 * one place. `key` is what gets stored; `cssVar` comes from app/fonts.ts.
 */
export type FontChoice = { key: string; label: string; cssVar: string; kind: "handwriting" | "serif" | "typewriter" | "rounded" };

export const FONT_CHOICES: FontChoice[] = [
  { key: "casual", label: "Caveat", cssVar: "--font-caveat", kind: "handwriting" },
  { key: "neat", label: "Patrick Hand", cssVar: "--font-patrick-hand", kind: "handwriting" },
  { key: "cursive", label: "Homemade Apple", cssVar: "--font-homemade-apple", kind: "handwriting" },
  { key: "messy", label: "Indie Flower", cssVar: "--font-indie-flower", kind: "handwriting" },
  { key: "marker", label: "Kalam", cssVar: "--font-kalam", kind: "handwriting" },
  { key: "cormorant", label: "Cormorant Garamond", cssVar: "--font-cormorant", kind: "serif" },
  { key: "playfair", label: "Playfair Display", cssVar: "--font-playfair", kind: "serif" },
  { key: "display", label: "Fraunces", cssVar: "--font-fraunces", kind: "serif" },
  { key: "courier", label: "Courier Prime", cssVar: "--font-courier-prime", kind: "typewriter" },
  { key: "typewriter", label: "Special Elite", cssVar: "--font-special-elite", kind: "typewriter" },
  { key: "quicksand", label: "Quicksand", cssVar: "--font-quicksand", kind: "rounded" },
];

export type ExtraFontKey = "cormorant" | "playfair" | "courier" | "quicksand";

export const fontStack = (key: string) => {
  const f = FONT_CHOICES.find((c) => c.key === key) ?? FONT_CHOICES[0];
  const fallback = f.kind === "serif" ? "Georgia, serif" : f.kind === "typewriter" ? "'Courier New', monospace" : f.kind === "rounded" ? "system-ui, sans-serif" : "cursive";
  return `var(${f.cssVar}), ${fallback}`;
};
