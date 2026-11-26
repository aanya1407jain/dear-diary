import type { FontKey } from "@/themes";
import type { PhotoFrame } from "./photoShapes";

/**
 * Everything you can put on a page. Coordinates are in the page's logical
 * pixels; (x, y) is the element's centre. Konva (editing) and the plain DOM
 * renderer (reading, page turns) both draw from this same data.
 */
type Placed = { id: string; x: number; y: number; rotation: number; scale: number };

export type StickerEl = Placed & { type: "sticker"; src: string; w: number; h: number; /** paper cutout: softer shadow */ flat?: boolean };
export type WashiEl = Placed & { type: "washi"; src: string; w: number; h: number };
export type TextEl = Placed & { type: "text"; text: string; font: FontKey | "display"; size: number; color: string };
export type PhotoEl = Placed & { type: "photo"; assetId: string; w: number; h: number; caption?: string; frame?: PhotoFrame };
export type DoodleEl = { id: string; type: "doodle"; points: number[]; brush: Brush; color: string; width: number };
export type FrameEl = { id: string; type: "frame"; src: string };

export type DecorEl = StickerEl | WashiEl | TextEl | PhotoEl | DoodleEl | FrameEl;
export type Brush = "pen" | "marker" | "highlighter" | "glitter";

export const BRUSH: Record<Brush, { width: number; opacity: number; label: string }> = {
  pen: { width: 3, opacity: 1, label: "pen" },
  marker: { width: 8, opacity: 0.9, label: "marker" },
  highlighter: { width: 20, opacity: 0.35, label: "highlighter" },
  glitter: { width: 5, opacity: 1, label: "glitter pen" },
};

export const pageKeyFor = (pageIndex: number) => (pageIndex === 0 ? "front" : `page:${pageIndex}`);

export const newId = () => Math.random().toString(36).slice(2, 10);

export function fontFamily(font: TextEl["font"]) {
  const map: Record<string, string> = {
    display: "var(--font-fraunces), Georgia, serif",
    neat: "var(--font-patrick-hand)",
    cursive: "var(--font-homemade-apple)",
    messy: "var(--font-indie-flower)",
    casual: "var(--font-caveat)",
    marker: "var(--font-kalam)",
    typewriter: "var(--font-special-elite)",
  };
  return map[font] ?? map.casual;
}
