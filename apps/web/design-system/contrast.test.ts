import { describe, expect, it } from "vitest";
import tokens from "../../../design/tokens.json";
import { contrast } from "./contrast";

const { color } = tokens;

describe("contrast", () => {
  it("is 21 between black and white, in any order", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrast("#ffffff", "#000000")).toBeCloseTo(21);
  });

  // The floor in docs/brand/BRAND.md, checked on the tokens themselves.
  it.each([
    ["text on the page", color.ink.value, color.snow.value],
    ["quiet text on the page", color.graphite.value, color.snow.value],
    ["white on cobalt", color.white.value, color.cobalt.value],
    // The quiet text of "You're up": white at 80% over cobalt.
    ["quiet text on cobalt", "#d5dbf9", color.cobalt.value],
    ["cobalt on dark", color.cobaltLift.value, color.ink.value],
    ["danger on the page", color.danger.value, color.snow.value],
    ["danger on dark", color.dangerLift.value, color.ink.value],
  ])("keeps %s readable", (_, text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });
});
