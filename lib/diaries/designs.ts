import { lookFromTheme, type DiaryLook } from "./look";

/**
 * Ready-made diary designs to pick from when you start. Each is a complete
 * look (cover, colours, paper, ink, closure, ribbon, desk theme) that you
 * can still change afterwards.
 */
export type Design = { id: string; name: string; note: string; look: DiaryLook };

const d = (id: string, name: string, note: string, theme: DiaryLook["theme"], extra: Partial<DiaryLook>): Design => ({
  id,
  name,
  note,
  look: lookFromTheme(theme, extra),
});

export const DESIGNS: Design[] = [
  d("vintage", "Vintage leather", "brass clasp, aged pages", "vintage-leather", {}),
  d("coquette", "Coquette", "lace, pearls and a big bow", "pastel-dream", { cover: "coquette", coverColor: "#f6c9d6", foil: "silver", ribbon: "#f7a8c8", closure: "ribbon", ink: "pink", font: "neat", tint: "pink" }),
  d("pink-gingham", "Pink gingham", "picnic-blanket cute", "pastel-dream", { cover: "gingham", coverColor: "#f4a7bd", closure: "elastic", ribbon: "#d9435a", tint: "white", paper: "dotted" }),
  d("cherry", "Cherry cola", "cherries on cream", "scrapbook-kraft", { cover: "cherry", coverColor: "#fbf1de", closure: "elastic", ribbon: "#d9435a", ink: "brown", font: "casual", paper: "ruled", tint: "cream" }),
  d("starry", "Starry night", "moon, stars, silver foil", "dark-academia", { cover: "starry", coverColor: "#1d2550", foil: "silver", ribbon: "#c9b3f0", closure: "padlock", ink: "blue", tint: "cream" }),
  d("pastel", "Pastel dream", "lilac clouds and a bow", "pastel-dream", {}),
  d("marble", "Rose marble", "soft pink with gold", "pastel-dream", { cover: "marble", coverColor: "#f3dfe2", foil: "gold", closure: "clasp", ribbon: "#c99a4b", ink: "black", font: "cursive", paper: "ruled", tint: "white" }),
  d("floral", "Floral garden", "fabric cover, pressed flowers", "floral-garden", {}),
  d("blue-gingham", "Blue gingham", "summer café vibes", "floral-garden", { cover: "gingham", coverColor: "#9cc3e6", closure: "elastic", ribbon: "#3d6ea8", ink: "blue", tint: "white", paper: "grid" }),
  d("corduroy", "Sage corduroy", "cosy and soft", "floral-garden", { cover: "corduroy", coverColor: "#8fae8b", foil: "gold", closure: "elastic", ribbon: "#f2e6cf", ink: "brown", tint: "cream" }),
  d("academia", "Dark academia", "green leather, candlelight", "dark-academia", {}),
  d("velvet", "Midnight velvet", "burgundy velvet, gold foil", "dark-academia", { cover: "velvet", coverColor: "#5e1a2c", foil: "gold", closure: "padlock", ribbon: "#d4af5f", ink: "brown", tint: "aged" }),
  d("y2k", "Y2K glitter", "holographic, gel pens", "y2k-glitter", {}),
  d("checker", "Checkerboard", "lilac checks, chrome title", "y2k-glitter", { cover: "checker", coverColor: "#b8a6ff", closure: "padlock", ribbon: "#ff8ae2", ink: "purple", font: "messy", tint: "lilac" }),
  d("kraft", "Scrapbook kraft", "kraft paper, twine and tags", "scrapbook-kraft", {}),
  d("denim", "Denim days", "jeans with a leather patch", "scrapbook-kraft", { cover: "denim", coverColor: "#4a6b9a", closure: "elastic", ribbon: "#e7b85a", ink: "blue", font: "marker", tint: "white", paper: "dotted" }),
  d("kawaii-mint", "Mint dots", "mint polka dots", "pastel-dream", { cover: "kawaii", coverColor: "#a8dcc4", closure: "ribbon", ribbon: "#f49ac1", ink: "purple", tint: "mint" }),
  d("linen", "Simple linen", "minimal, oat and ink", "vintage-leather", { cover: "linen", coverColor: "#d9cdb4", foil: "emboss", closure: "elastic", ribbon: "#3b2a4a", ink: "black", font: "neat", tint: "white", edge: "plain" }),
];
