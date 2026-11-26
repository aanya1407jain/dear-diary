import { FRAMES, WASHI } from "@/lib/stickers/manifest";
import { newId, type DecorEl } from "./types";

const st = (pack: string, name: string, x: number, y: number, rotation = 0, scale = 0.7): DecorEl => ({
  id: newId(),
  type: "sticker",
  src: `/stickers/packs/${pack}/${name}.svg`,
  w: pack === "ribbons" && name === "banner-ribbon" ? 120 : 120,
  h: pack === "ribbons" && name === "banner-ribbon" ? 80 : 120,
  x,
  y,
  rotation,
  scale,
});
const washi = (name: string, x: number, y: number, rotation: number, w = 150): DecorEl => ({
  id: newId(),
  type: "washi",
  src: WASHI.find((t) => t.id === name)?.src ?? WASHI[0].src,
  w,
  h: 30,
  x,
  y,
  rotation,
  scale: 1,
});
const text = (t: string, x: number, y: number, size: number, font: "casual" | "cursive" | "display" | "messy" | "marker", color = "#3b2a4a", rotation = 0): DecorEl => ({
  id: newId(),
  type: "text",
  text: t,
  font,
  size,
  color,
  x,
  y,
  rotation,
  scale: 1,
});
const frame = (name: string): DecorEl => ({ id: newId(), type: "frame", src: FRAMES.find((f) => f.id === name)?.src ?? FRAMES[0].src });

export type Template = { id: string; name: string; make: (W: number, H: number, owner?: string) => DecorEl[] };

/** Ready-made front pages to start from (everything stays editable). */
export const TEMPLATES: Template[] = [
  {
    id: "cottage",
    name: "cottage garden",
    make: (W, H, owner) => [
      frame("floral-corners"),
      washi("floral-cream", W / 2, 70, -3),
      text("this diary belongs to", W / 2, H * 0.36, 28, "cursive"),
      text(owner ?? "me ✿", W / 2, H * 0.46, 40, "casual", "#8a5a3c"),
      st("florals", "daisy", W * 0.2, H * 0.72, -12),
      st("pressed-flowers", "pressed-lavender", W * 0.78, H * 0.7, 14, 0.8),
      st("butterflies", "pastel-butterfly", W * 0.5, H * 0.82, 6, 0.55),
    ],
  },
  {
    id: "kawaii",
    name: "kawaii",
    make: (W, H, owner) => [
      washi("pink-gingham", W * 0.3, 60, -8, 130),
      washi("lilac-dots", W * 0.72, 66, 6, 120),
      text("my little secrets", W / 2, H * 0.34, 34, "messy", "#c9487a", -3),
      text(owner ? `— ${owner}` : "— me", W / 2, H * 0.44, 28, "casual", "#6a3d9a"),
      st("hearts", "puffy-heart", W * 0.22, H * 0.62, -10, 0.6),
      st("bows", "classic-bow", W * 0.5, H * 0.2, 0, 0.6),
      st("clouds", "smiling-cloud", W * 0.76, H * 0.62, 8, 0.65),
      st("cherries", "smiley-cherries", W * 0.5, H * 0.78, 0, 0.6),
    ],
  },
  {
    id: "night",
    name: "3am thoughts",
    make: (W, H, owner) => [
      frame("doodle-stars"),
      st("moons", "sleepy-moon", W / 2, H * 0.22, 0, 0.9),
      text("thoughts at 3am", W / 2, H * 0.44, 36, "display", "#2b2f5a"),
      text(owner ? `by ${owner}` : "do not read!!", W / 2, H * 0.53, 26, "casual", "#6a3d9a", -2),
      st("stars", "twinkle-cluster", W * 0.22, H * 0.74, -8, 0.6),
      st("stars", "shooting-star", W * 0.78, H * 0.76, 10, 0.6),
    ],
  },
  {
    id: "scrapbook",
    name: "scrapbook",
    make: (W, H, owner) => [
      frame("hand-dashed"),
      washi("kraft-hearts", W * 0.5, 54, 2, 170),
      text("this diary belongs to", W / 2, H * 0.3, 26, "marker", "#2e2a26"),
      text(owner ?? "________", W / 2, H * 0.38, 34, "casual", "#2e2a26"),
      st("ribbons", "banner-ribbon", W * 0.5, H * 0.56, -4, 1),
      st("cats", "sleepy-cat", W * 0.24, H * 0.78, -6, 0.7),
      st("cherries", "cherry-with-bow", W * 0.78, H * 0.8, 10, 0.6),
    ],
  },
];

export const QUOTES = ["this diary belongs to", "do not read!!", "my little secrets", "thoughts at 3am", "dear diary,", "it's okay to feel", "one day at a time ✿", "softly, slowly"];
