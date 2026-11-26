import { describe, expect, it } from "vitest";
import { applyMatrix, clipHalfPlane, computeFold, constrain, cornerOf, targetOf, type Vec } from "./fold";

const W = 440;
const H = 624;
const close = (a: Vec, b: Vec, eps = 1e-6) => {
  expect(a.x).toBeCloseTo(b.x, 4);
  expect(a.y).toBeCloseTo(b.y, 4);
  void eps;
};
const area = (poly: Vec[]) =>
  Math.abs(poly.reduce((s, p, i) => s + p.x * poly[(i + 1) % poly.length].y - poly[(i + 1) % poly.length].x * p.y, 0)) / 2;

describe("clipHalfPlane", () => {
  it("cuts a square in half", () => {
    const sq = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 2 },
      { x: 0, y: 2 },
    ];
    expect(area(clipHalfPlane(sq, { x: 1, y: 0 }, { x: 1, y: 0 }))).toBeCloseTo(2);
  });
});

describe("computeFold", () => {
  for (const dir of ["forward", "backward"] as const) {
    for (const corner of ["bottom", "top"] as const) {
      it(`${dir}/${corner}: untouched when pointer is on the corner`, () => {
        const f = computeFold(W, H, dir, corner, cornerOf(W, H, dir, corner));
        expect(f.progress).toBe(0);
        expect(area(f.frontClip)).toBeCloseTo(W * H);
        expect(f.backClip).toHaveLength(0);
      });

      it(`${dir}/${corner}: fully turned lands the back page exactly on the other side`, () => {
        const f = computeFold(W, H, dir, corner, targetOf(W, H, dir, corner));
        expect(f.progress).toBeCloseTo(1);
        expect(area(f.backClip)).toBeCloseTo(W * H, 0);
        // Back page local (0,0) must land at the top-left of the destination page.
        const destX = dir === "forward" ? -W : 0;
        close(applyMatrix(f.backMatrix, { x: 0, y: 0 }), { x: destX, y: 0 });
        close(applyMatrix(f.backMatrix, { x: W, y: H }), { x: destX + W, y: H });
      });

      it(`${dir}/${corner}: half-way fold conserves paper area`, () => {
        const C = cornerOf(W, H, dir, corner);
        const P = { x: C.x + (dir === "forward" ? -W * 0.6 : W * 0.6), y: C.y + (corner === "bottom" ? -80 : 80) };
        const f = computeFold(W, H, dir, corner, P);
        expect(area(f.frontClip) + area(f.backClip)).toBeCloseTo(W * H, 0);
        // The flap's corner is exactly where the pointer is.
        const flapHasPointer = f.flap.some((p) => Math.hypot(p.x - P.x, p.y - P.y) < 1e-3);
        expect(flapHasPointer).toBe(true);
      });
    }
  }
});

describe("constrain", () => {
  it("keeps the corner within reach of the spine", () => {
    const p = constrain({ x: -2000, y: H + 500 }, W, H, "bottom");
    expect(Math.hypot(p.x, p.y - H)).toBeLessThanOrEqual(W + 1e-6);
  });
});
