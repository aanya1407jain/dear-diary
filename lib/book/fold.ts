/**
 * Page-turn geometry (pure math, no DOM).
 *
 * Coordinates: the spine is x = 0, y goes down, the right page covers
 * [0, W] × [0, H] and the left page [-W, 0] × [0, H].
 *
 * A turning sheet is folded along the perpendicular bisector of its grabbed
 * corner C and the pointer P. The part on C's side flips over: we show it as
 * the sheet's *back* reflected across the fold line. Everything else stays
 * flat. That's the classic paper-fold technique (no WebGL needed), and it
 * keeps real DOM text on both sides of the page.
 */

export type Vec = { x: number; y: number };
export type Dir = "forward" | "backward";
export type Corner = "bottom" | "top";
/** CSS matrix(a, b, c, d, e, f) */
export type Matrix = [number, number, number, number, number, number];

export type Fold = {
  /** Polygon of the still-flat part of the front, in the front page's local coords. */
  frontClip: Vec[];
  /** Polygon of the flap, in the back page's local coords (before transform). */
  backClip: Vec[];
  /** CSS transform placing the back page (transform-origin 0 0, at page origin). */
  backMatrix: Matrix;
  /** Region uncovered by the fold (where the page underneath shows), page coords. */
  revealed: Vec[];
  /** Where the flap lies after folding, page coords. */
  flap: Vec[];
  /** A point on the fold line and its unit normal (pointing towards the flat part). */
  mid: Vec;
  normal: Vec;
  /** 0 = flat, 1 = fully turned. */
  progress: number;
};

const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y;
const len = (a: Vec) => Math.hypot(a.x, a.y);

/** The corner being dragged, in page coords. */
export function cornerOf(W: number, H: number, dir: Dir, corner: Corner): Vec {
  return { x: dir === "forward" ? W : -W, y: corner === "bottom" ? H : 0 };
}

/** Where that corner ends up when the turn completes. */
export function targetOf(W: number, H: number, dir: Dir, corner: Corner): Vec {
  return { x: dir === "forward" ? -W : W, y: corner === "bottom" ? H : 0 };
}

/**
 * Keep the pointer where a real page could be: the sheet stays attached at
 * the spine, so the corner can't be further than W from the spine point on
 * its own edge, nor further than the diagonal from the opposite one.
 */
export function constrain(P: Vec, W: number, H: number, corner: Corner): Vec {
  const near = { x: 0, y: corner === "bottom" ? H : 0 };
  const far = { x: 0, y: corner === "bottom" ? 0 : H };
  let p = { ...P };
  const d1 = sub(p, near);
  const l1 = len(d1);
  if (l1 > W) p = { x: near.x + (d1.x / l1) * W, y: near.y + (d1.y / l1) * W };
  const diag = Math.hypot(W, H);
  const d2 = sub(p, far);
  const l2 = len(d2);
  if (l2 > diag) p = { x: far.x + (d2.x / l2) * diag, y: far.y + (d2.y / l2) * diag };
  return p;
}

/** Clip a convex polygon to the half-plane {X : (X - m)·n >= 0}. */
export function clipHalfPlane(poly: Vec[], m: Vec, n: Vec): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = dot(sub(a, m), n);
    const db = dot(sub(b, m), n);
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

export function computeFold(W: number, H: number, dir: Dir, corner: Corner, pointer: Vec): Fold {
  const C = cornerOf(W, H, dir, corner);
  const P = constrain(pointer, W, H, corner);
  const x0 = dir === "forward" ? 0 : -W; // sheet's left edge in page coords
  const sheet: Vec[] = [
    { x: x0, y: 0 },
    { x: x0 + W, y: 0 },
    { x: x0 + W, y: H },
    { x: x0, y: H },
  ];

  const d = sub(P, C);
  const dl = len(d);
  // Not folded at all.
  if (dl < 0.5) {
    const local = sheet.map((p) => ({ x: p.x - x0, y: p.y }));
    return {
      frontClip: local,
      backClip: [],
      backMatrix: [1, 0, 0, 1, 0, 0],
      revealed: [],
      flap: [],
      mid: C,
      normal: { x: dir === "forward" ? -1 : 1, y: 0 },
      progress: 0,
    };
  }

  const n = { x: d.x / dl, y: d.y / dl }; // points from C towards P = towards the flat part
  const M = { x: (C.x + P.x) / 2, y: (C.y + P.y) / 2 };

  const flat = clipHalfPlane(sheet, M, n);
  const folded = clipHalfPlane(sheet, M, { x: -n.x, y: -n.y });

  // Reflection across the fold line: R(X) = L X + r
  const L = [
    [1 - 2 * n.x * n.x, -2 * n.x * n.y],
    [-2 * n.x * n.y, 1 - 2 * n.y * n.y],
  ];
  const k = 2 * dot(M, n);
  const r = { x: k * n.x, y: k * n.y };
  const reflect = (X: Vec): Vec => ({
    x: L[0][0] * X.x + L[0][1] * X.y + r.x,
    y: L[1][0] * X.x + L[1][1] * X.y + r.y,
  });

  // Back-page local (u, v) ↔ sheet point A(u, v) = (s·u + t, v).
  // forward: back lands on the left page, so A(u,v) = (W - u, v)
  // backward: back lands on the right page, so A(u,v) = (-u, v)
  const s = -1;
  const t = dir === "forward" ? W : 0;
  const Ainv = (X: Vec): Vec => ({ x: (X.x - t) / s, y: X.y });

  // backMatrix = R ∘ A
  const a = L[0][0] * s;
  const b = L[1][0] * s;
  const c = L[0][1];
  const dd = L[1][1];
  const e = L[0][0] * t + r.x;
  const f = L[1][0] * t + r.y;

  // Progress: how far the corner travelled towards its target.
  const T = targetOf(W, H, dir, corner);
  const progress = Math.min(1, Math.max(0, dot(sub(P, C), sub(T, C)) / dot(sub(T, C), sub(T, C))));

  return {
    frontClip: flat.map((p) => ({ x: p.x - x0, y: p.y })),
    backClip: folded.map(Ainv),
    backMatrix: [a, b, c, dd, e, f],
    revealed: folded,
    flap: folded.map(reflect),
    mid: M,
    normal: n,
    progress,
  };
}

/** Apply a CSS matrix to a point (handy for tests). */
export function applyMatrix(m: Matrix, p: Vec): Vec {
  return { x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] };
}

export const polygonCss = (pts: Vec[]) =>
  pts.length < 3 ? "polygon(0 0, 0 0, 0 0)" : `polygon(${pts.map((p) => `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`).join(", ")})`;

export const matrixCss = (m: Matrix) => `matrix(${m.map((v) => +v.toFixed(5)).join(", ")})`;
