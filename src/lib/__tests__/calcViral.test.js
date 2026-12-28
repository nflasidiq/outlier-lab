import { describe, expect, it } from "vitest";
import { calcViral, getLabel, median } from "../calcViral.js";

describe("median", () => {
  it("returns the middle value for an odd number of items", () => {
    expect(median([5000, 8000, 20000, 25000, 400000])).toBe(20000);
  });

  it("averages the two middle values for an even number of items", () => {
    expect(median([1, 2, 3, 4])).toBe(2.5);
  });

  it("returns null for an empty list", () => {
    expect(median([])).toBeNull();
  });

  it("does not change the original list while sorting", () => {
    const numbers = [3, 1, 2];

    median(numbers);

    expect(numbers).toEqual([3, 1, 2]);
  });
});

describe("getLabel", () => {
  it.each([
    [3, "VIRAL"],
    [2.99, "LUMAYAN"],
    [1.5, "LUMAYAN"],
    [1.49, "NORMAL"],
    [1, "NORMAL"],
    [0.99, "DI_BAWAH_NORMAL"],
  ])("returns the expected label for score %s", (score, expectedLabel) => {
    expect(getLabel(score)).toBe(expectedLabel);
  });

  it("returns the uncountable label when the score is null", () => {
    expect(getLabel(null)).toBe("TIDAK_BISA_DIHITUNG");
  });
});

describe("calcViral", () => {
  it("calculates the median, average, scores, and labels", () => {
    const items = [
      { id: "a", views: 5000 },
      { id: "b", views: 8000 },
      { id: "c", views: 20000 },
      { id: "d", views: 25000 },
      { id: "e", views: 400000 },
    ];

    const result = calcViral(items);

    expect(result.median).toBe(20000);
    expect(result.average).toBe(91600);
    expect(result.items.map(({ score, label }) => [score, label])).toEqual([
      [0.25, "DI_BAWAH_NORMAL"],
      [0.4, "DI_BAWAH_NORMAL"],
      [1, "NORMAL"],
      [1.25, "NORMAL"],
      [20, "VIRAL"],
    ]);
    expect(items[0]).toEqual({ id: "a", views: 5000 });
  });

  it("avoids division by zero when the median views are zero", () => {
    const result = calcViral([{ views: 0 }, { views: 0 }, { views: 100 }]);

    expect(result.median).toBe(0);
    expect(result.items.map(({ score, label }) => [score, label])).toEqual([
      [null, "TIDAK_BISA_DIHITUNG"],
      [null, "TIDAK_BISA_DIHITUNG"],
      [null, "TIDAK_BISA_DIHITUNG"],
    ]);
  });

  it("returns empty items and a zero average for an empty list", () => {
    expect(calcViral([])).toEqual({
      median: null,
      average: 0,
      items: [],
    });
  });
});
