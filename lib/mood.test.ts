import { describe, expect, it } from "vitest";
import { shouldOfferSupport } from "./mood";

describe("gentle support trigger", () => {
  it("offers after three heavy days in a row", () => {
    expect(
      shouldOfferSupport([
        { date: "2026-11-24", mood: "heavy" },
        { date: "2026-11-25", mood: "heavy" },
        { date: "2026-11-26", mood: "heavy" },
      ]),
    ).toBe(true);
  });

  it("doesn't for two, or when a lighter day breaks the run", () => {
    expect(shouldOfferSupport([{ date: "2026-11-25", mood: "heavy" }, { date: "2026-11-26", mood: "heavy" }])).toBe(false);
    expect(
      shouldOfferSupport([
        { date: "2026-11-23", mood: "heavy" },
        { date: "2026-11-24", mood: "happy" },
        { date: "2026-11-25", mood: "heavy" },
        { date: "2026-11-26", mood: "heavy" },
      ]),
    ).toBe(false);
  });

  it("doesn't when the heavy days are far apart", () => {
    expect(
      shouldOfferSupport([
        { date: "2026-10-01", mood: "heavy" },
        { date: "2026-11-01", mood: "heavy" },
        { date: "2026-11-26", mood: "heavy" },
      ]),
    ).toBe(false);
  });

  it("ignores days with no mood sticker", () => {
    expect(
      shouldOfferSupport([
        { date: "2026-11-24", mood: "heavy" },
        { date: "2026-11-25" },
        { date: "2026-11-25", mood: "heavy" },
        { date: "2026-11-26", mood: "heavy" },
      ]),
    ).toBe(true);
  });
});
