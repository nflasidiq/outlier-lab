import { describe, expect, it } from "vitest";
import { parseDuration } from "../parseDuration.js";

describe("parseDuration", () => {
  it.each([
    ["PT1H26M26S", 5186],
    ["PT45S", 45],
    ["PT10M", 600],
    ["PT1H", 3600],
    ["P1DT2H", 93600],
    ["P0D", 0],
  ])("converts %s to %i seconds", (input, expected) => {
    expect(parseDuration(input)).toBe(expected);
  });

  it.each(["", "invalid", "PT", "P1DT", "PT2M1H", null, 123])(
    "returns 0 for invalid input: %s",
    (input) => {
      expect(parseDuration(input)).toBe(0);
    },
  );
});
