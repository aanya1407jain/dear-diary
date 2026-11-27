import { CUTOUTS, FRAMES, STICKER_PACKS, WASHI } from "@/lib/stickers/manifest";
import { newId, type DecorEl } from "./types";

const stickerSize = (pack: string, name: string) =>
  STICKER_PACKS.find((p) => p.id === pack)?.stickers.find((s) => s.id === `${pack}/${name}`) ?? { w: 120, h: 120 };
const st = (pack: string, name: string, x: number, y: number, rotation = 0, scale = 0.7): DecorEl => ({
  id: newId(),
  type: "sticker",
  src: `/stickers/packs/${pack}/${name}.svg`,
  w: stickerSize(pack, name).w,
  h: stickerSize(pack, name).h,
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
const cut = (name: string, x: number, y: number, rotation = 0, scale = 0.8): DecorEl => {
  const c = CUTOUTS.find((k) => k.id === name) ?? CUTOUTS[0];
  return { id: newId(), type: "sticker", flat: true, src: c.src, w: c.w, h: c.h, x, y, rotation, scale };
};
const frame = (name: string): DecorEl => ({ id: newId(), type: "frame", src: FRAMES.find((f) => f.id === name)?.src ?? FRAMES[0].src });
/** A loose SVG piece (not in a sticker pack) placed as a flat paper cutout. */
const piece = (src: string, w: number, h: number, x: number, y: number, rotation = 0, scale = 1): DecorEl => ({
  id: newId(),
  type: "sticker",
  flat: true,
  src,
  w,
  h,
  x,
  y,
  rotation,
  scale,
});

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
  {
    id: "coquette",
    name: "coquette",
    make: (W, H, owner) => [
      frame("lace-edge"),
      st("coquette", "satin-bow-pearls", W / 2, H * 0.17, 0, 0.8),
      cut("lace-doily", W / 2, H * 0.44, 0, 1.15),
      text("this diary belongs to", W / 2, H * 0.41, 22, "cursive", "#b4486e"),
      text(owner ?? "me ♡", W / 2, H * 0.48, 32, "cursive", "#8a3a5c"),
      st("coquette", "pearl-strand", W * 0.5, H * 0.66, -4, 0.8),
      st("coquette", "ballet-slipper", W * 0.24, H * 0.8, -12, 0.6),
      st("coquette", "perfume-bottle", W * 0.76, H * 0.8, 10, 0.6),
    ],
  },
  {
    id: "cafe",
    name: "café date",
    make: (W, H, owner) => [
      frame("gingham-border"),
      washi("strawberry-print", W * 0.5, 60, -3, 170),
      cut("ticket-stub", W / 2, H * 0.36, -3, 0.95),
      text(owner ? `${owner}'s diary` : "my diary", W / 2, H * 0.36, 26, "marker", "#b8324a", -3),
      st("sweets", "iced-coffee", W * 0.24, H * 0.62, -8, 0.7),
      st("sweets", "strawberry", W * 0.76, H * 0.6, 12, 0.6),
      st("sweets", "macarons", W * 0.5, H * 0.74, 0, 0.65),
      cut("receipt-strip", W * 0.82, H * 0.86, 8, 0.4),
      text("today's special: me", W * 0.38, H * 0.88, 18, "casual", "#8a5a3c", -2),
    ],
  },
  {
    id: "celestial",
    name: "celestial",
    make: (W, H, owner) => [
      frame("stars-and-moons"),
      st("celestial", "sun-face", W * 0.3, H * 0.2, -8, 0.7),
      st("moons", "crescent-with-stars", W * 0.72, H * 0.22, 8, 0.7),
      text("written in the stars", W / 2, H * 0.42, 30, "display", "#2b2f5a"),
      text(owner ? `— ${owner}` : "— me", W / 2, H * 0.5, 24, "cursive", "#6a3d9a"),
      st("celestial", "constellation", W * 0.5, H * 0.66, 0, 0.75),
      st("celestial", "ringed-planet", W * 0.22, H * 0.82, -10, 0.6),
      st("celestial", "comet", W * 0.78, H * 0.82, 12, 0.6),
    ],
  },
  {
    id: "garden",
    name: "garden diary",
    make: (W, H, owner) => [
      frame("vine-leaves"),
      washi("sage-checks", W * 0.5, 58, 2, 160),
      cut("paper-label-scalloped", W / 2, H * 0.36, 0, 1),
      text(owner ? `${owner}'s garden` : "little garden", W / 2, H * 0.36, 26, "casual", "#2f5a3a"),
      st("garden", "mushroom", W * 0.24, H * 0.62, -6, 0.7),
      st("garden", "potted-sunflower", W * 0.76, H * 0.62, 6, 0.7),
      st("garden", "bee", W * 0.56, H * 0.5, 14, 0.45),
      st("garden", "four-leaf-clover", W * 0.5, H * 0.8, 0, 0.55),
    ],
  },
  {
    id: "y2k",
    name: "y2k",
    make: (W, H, owner) => [
      frame("polka-dots"),
      st("y2k", "chrome-heart", W / 2, H * 0.24, 0, 0.9),
      text(owner ? `${owner}'s world` : "my world", W / 2, H * 0.42, 34, "messy", "#c9487a", -4),
      text("keep out!!", W / 2, H * 0.5, 24, "marker", "#6a3d9a", 3),
      st("y2k", "flip-phone", W * 0.22, H * 0.7, -14, 0.65),
      st("y2k", "star-sunglasses", W * 0.76, H * 0.66, 10, 0.65),
      st("y2k", "butterfly-clip", W * 0.5, H * 0.82, 0, 0.6),
      st("doodles", "star-burst", W * 0.8, H * 0.86, 0, 0.45),
    ],
  },
  {
    id: "vintage",
    name: "vintage letters",
    make: (W, H, owner) => [
      frame("vintage-stamp-edge"),
      cut("torn-kraft-scrap", W / 2, H * 0.35, -2, 1.1),
      text("dear diary,", W / 2, H * 0.32, 30, "cursive", "#4a2e1c"),
      text(owner ? `yours, ${owner}` : "yours, always", W / 2, H * 0.39, 20, "casual", "#4a2e1c"),
      st("vintage", "postage-stamp", W * 0.78, H * 0.16, 8, 0.6),
      st("vintage", "wax-seal", W * 0.5, H * 0.56, 0, 0.6),
      cut("envelope-small", W * 0.28, H * 0.76, -8, 0.7),
      st("vintage", "old-key", W * 0.72, H * 0.78, 20, 0.6),
    ],
  },
  {
    id: "cozy",
    name: "cozy nights",
    make: (W, H, owner) => [
      frame("scalloped"),
      cut("polaroid-empty", W * 0.34, H * 0.3, -6, 0.8),
      cut("sticky-note-yellow", W * 0.7, H * 0.32, 6, 0.7),
      text("note to self: rest", W * 0.7, H * 0.32, 16, "messy", "#3b2a4a", 6),
      text(owner ? `${owner}'s little book` : "my little book", W / 2, H * 0.55, 28, "casual", "#5a3a2a"),
      st("cozy", "steamy-mug", W * 0.22, H * 0.76, -6, 0.65),
      st("cozy", "candle", W * 0.5, H * 0.8, 0, 0.6),
      st("cozy", "open-book", W * 0.78, H * 0.76, 8, 0.65),
    ],
  },
  {
    id: "doodle",
    name: "doodle page",
    make: (W, H, owner) => [
      frame("hand-dashed"),
      cut("index-card-lined", W / 2, H * 0.34, -2, 1),
      text("this diary belongs to", W / 2, H * 0.31, 22, "marker", "#23408e"),
      text(owner ?? "__________", W / 2, H * 0.37, 28, "messy", "#23408e"),
      st("doodles", "squiggle-underline", W / 2, H * 0.45, 0, 0.9),
      st("doodles", "curly-arrow", W * 0.3, H * 0.6, -10, 0.8),
      st("animals", "frog", W * 0.68, H * 0.66, 6, 0.7),
      st("doodles", "hearts-trail", W * 0.5, H * 0.84, 0, 0.8),
    ],
  },
  {
    id: "freeform-blank",
    name: "freeform blank",
    make: () => [],
  },
  {
    id: "daily-reflection",
    name: "daily reflection",
    make: (W, H) => [
      frame("double-rule"),
      text("today is ____________", W / 2, H * 0.1, 26, "cursive", "#4a3f45"),
      text("how I feel:", W * 0.21, H * 0.21, 20, "casual", "#6b5866"),
      text("one thing I learned:", W * 0.29, H * 0.42, 20, "casual", "#6b5866"),
      text("tomorrow I want to:", W * 0.28, H * 0.63, 20, "casual", "#6b5866"),
      st("pressed-flowers", "pressed-daisy", W * 0.85, H * 0.89, 12, 0.4),
    ],
  },
  {
    id: "gratitude-highlights",
    name: "gratitude & highlights",
    make: (W, H) => [
      frame("floral-corners-2"),
      text("three good things", W / 2, H * 0.11, 28, "cursive", "#8a5a3c"),
      text("1.", W * 0.13, H * 0.21, 22, "marker", "#c9487a"),
      text("2.", W * 0.13, H * 0.31, 22, "marker", "#c9487a"),
      text("3.", W * 0.13, H * 0.41, 22, "marker", "#c9487a"),
      washi("floral-cream", W / 2, H * 0.51, -2, W * 0.42),
      text("highlight of the day", W / 2, H * 0.59, 26, "casual", "#8a5a3c"),
      st("stars", "puffy-star", W * 0.85, H * 0.1, 12, 0.35),
      st("hearts", "heart-trio", W * 0.18, H * 0.88, -8, 0.42),
      st("butterflies", "pastel-butterfly", W * 0.83, H * 0.86, 10, 0.42),
    ],
  },
  {
    id: "mood-habit",
    name: "mood & habit grid",
    make: (W, H) => [
      frame("stitched-thread"),
      text("today's mood", W / 2, H * 0.09, 26, "cursive", "#6a3d9a"),
      piece("/stickers/frames/mood-faces.svg", 320, 72, W / 2, H * 0.18, 0, (W / 440) * 0.95),
      text("habit tracker", W / 2, H * 0.3, 24, "marker", "#c9487a", -2),
      piece("/stickers/frames/habit-grid.svg", 340, 204, W / 2, H * 0.48, 0, (W / 440) * 0.98),
      text("notes", W * 0.17, H * 0.7, 20, "casual", "#6b5866"),
      st("stationery", "pencil", W * 0.85, H * 0.88, -20, 0.42),
    ],
  },
  {
    id: "photo-collage",
    name: "scrapbook photo collage",
    make: (W, H) => {
      const k = (W / 440) * 0.85;
      return [
        frame("gingham-ribbon"),
        text("memories", W / 2, H * 0.09, 30, "cursive", "#5a6f8a"),
        cut("polaroid-empty", W * 0.3, H * 0.3, -6, k),
        cut("polaroid-empty", W * 0.7, H * 0.29, 5, k),
        cut("polaroid-empty", W * 0.33, H * 0.63, 4, k),
        cut("polaroid-empty", W * 0.69, H * 0.65, -5, k),
        washi("pink-gingham", W * 0.27, H * 0.18, -24, W * 0.16),
        washi("lilac-dots", W * 0.73, H * 0.165, 18, W * 0.16),
        washi("mint-stripes", W * 0.33, H * 0.505, 8, W * 0.16),
        washi("cloud-blue", W * 0.7, H * 0.525, -14, W * 0.16),
        text("little moments ♡", W * 0.42, H * 0.88, 20, "casual", "#5a6f8a", -2),
        st("cozy", "instant-camera", W * 0.8, H * 0.87, 10, 0.42),
      ];
    },
  },
];

export const QUOTES = ["this diary belongs to", "do not read!!", "my little secrets", "thoughts at 3am", "dear diary,", "it's okay to feel", "one day at a time ✿", "softly, slowly"];
