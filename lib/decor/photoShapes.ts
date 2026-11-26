/**
 * Shapes a photo can be cut into. Each returns an SVG path in the photo's own
 * box (0..w, 0..h). The same path clips the photo on the canvas (Konva) and
 * on the page (SVG), so both always look identical.
 */
export type PhotoFrame = "polaroid" | "plain" | "rounded" | "circle" | "heart" | "torn" | "taped";

export const PHOTO_FRAMES: { id: PhotoFrame; label: string }[] = [
  { id: "polaroid", label: "polaroid" },
  { id: "plain", label: "plain" },
  { id: "rounded", label: "rounded" },
  { id: "circle", label: "circle cutout" },
  { id: "heart", label: "heart cutout" },
  { id: "torn", label: "torn paper" },
  { id: "taped", label: "taped" },
];

/** Shapes that get a white die-cut edge, like a sticker. */
export const OUTLINED: PhotoFrame[] = ["circle", "heart", "torn"];

function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function shapePath(frame: PhotoFrame, w: number, h: number, seed = "x"): string {
  switch (frame) {
    case "circle": {
      const r = Math.min(w, h) / 2;
      const cx = w / 2;
      const cy = h / 2;
      return `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
    }
    case "heart": {
      const s = Math.min(w, h);
      const ox = (w - s) / 2;
      const oy = (h - s) / 2;
      const p = (x: number, y: number) => `${(ox + x * s).toFixed(1)} ${(oy + y * s).toFixed(1)}`;
      return `M ${p(0.5, 0.92)} C ${p(0.12, 0.66)} ${p(-0.02, 0.4)} ${p(0.08, 0.2)} C ${p(0.18, 0.02)} ${p(0.42, 0.02)} ${p(0.5, 0.2)} C ${p(0.58, 0.02)} ${p(0.82, 0.02)} ${p(0.92, 0.2)} C ${p(1.02, 0.4)} ${p(0.88, 0.66)} ${p(0.5, 0.92)} Z`;
    }
    case "rounded": {
      const r = Math.min(w, h) * 0.12;
      return `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${h - r} Q ${w} ${h} ${w - r} ${h} H ${r} Q 0 ${h} 0 ${h - r} V ${r} Q 0 0 ${r} 0 Z`;
    }
    case "torn": {
      // Rough, irregular edges, stable for this photo.
      const rnd = seeded(seed);
      const pts: string[] = [];
      const j = () => 2 + rnd() * 7;
      const steps = 14;
      for (let i = 0; i <= steps; i++) pts.push(`${((w * i) / steps).toFixed(1)} ${j().toFixed(1)}`);
      for (let i = 1; i <= steps; i++) pts.push(`${(w - j()).toFixed(1)} ${((h * i) / steps).toFixed(1)}`);
      for (let i = steps - 1; i >= 0; i--) pts.push(`${((w * i) / steps).toFixed(1)} ${(h - j()).toFixed(1)}`);
      for (let i = steps - 1; i >= 1; i--) pts.push(`${j().toFixed(1)} ${((h * i) / steps).toFixed(1)}`);
      return `M ${pts.join(" L ")} Z`;
    }
    default:
      return `M 0 0 H ${w} V ${h} H 0 Z`;
  }
}
