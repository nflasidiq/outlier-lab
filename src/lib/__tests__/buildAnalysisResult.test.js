import { describe, expect, it } from "vitest";
import { buildAnalysisResult } from "../buildAnalysisResult.js";

describe("buildAnalysisResult", () => {
  it("joins API data to the pasted links and calculates the analysis", () => {
    const result = buildAnalysisResult({
      validLinks: [
        {
          id: "dQw4w9WgXcQ",
          url: "https://youtu.be/dQw4w9WgXcQ",
          isShortsUrl: false,
        },
      ],
      invalidLinks: [],
      duplicatesRemoved: 0,
      truncatedCount: 0,
      apiResult: {
        items: [
          {
            id: "dQw4w9WgXcQ",
            title: "Full recap",
            views: 1200,
            duration: "PT1H26M26S",
          },
        ],
        missingIds: [],
      },
      tab: "long",
    });

    expect(result.stats).toMatchObject({
      median: 1200,
      average: 1200,
      count: 1,
      top: {
        id: "dQw4w9WgXcQ",
        score: 1,
        label: "NORMAL",
        durationSeconds: 5186,
        pattern: "FULL_SEASON",
      },
    });
    expect(result.rows[0].url).toBe("https://youtu.be/dQw4w9WgXcQ");
    expect(result.rows[0].warnings).toEqual([]);
    expect(result.recommendation.type).toBe("NONE");
    expect(result.notices.map((notice) => notice.text)).toContain(
      "Hanya 1 video berhasil ditarik; skornya selalu 1.0x dan rekomendasi kurang bermakna.",
    );
  });

  it("creates notices for invalid, duplicate, missing, short-sample, and wrong-tab links", () => {
    const result = buildAnalysisResult({
      validLinks: [
        {
          id: "dQw4w9WgXcQ",
          url: "https://www.youtube.com/shorts/dQw4w9WgXcQ",
          isShortsUrl: true,
        },
        {
          id: "abc123XYZ_-",
          url: "https://youtu.be/abc123XYZ_-",
          isShortsUrl: false,
        },
      ],
      invalidLinks: [
        { line: "not a link", reason: "Format link tidak valid." },
      ],
      duplicatesRemoved: 1,
      truncatedCount: 1,
      apiResult: {
        items: [
          {
            id: "dQw4w9WgXcQ",
            title: "Video pendek",
            views: 200,
            duration: "PT45S",
          },
        ],
        missingIds: ["abc123XYZ_-"],
      },
      tab: "long",
    });

    expect(result.missing).toEqual([
      { id: "abc123XYZ_-", url: "https://youtu.be/abc123XYZ_-" },
    ]);
    expect(result.rows[0].warnings).toEqual(["SHORTS_IN_LONG_TAB"]);
    expect(result.notices.map((notice) => notice.level)).toEqual([
      "info",
      "warning",
      "warning",
      "warning",
      "warning",
      "warning",
      "warning",
    ]);
  });

  it("rejects API items that do not match a requested ID", () => {
    expect(() =>
      buildAnalysisResult({
        validLinks: [],
        invalidLinks: [],
        duplicatesRemoved: 0,
        truncatedCount: 0,
        apiResult: {
          items: [{ id: "unexpected", views: 1, duration: "PT1M" }],
          missingIds: [],
        },
        tab: "long",
      }),
    ).toThrow("Respons API berisi ID video yang tidak diminta.");
  });
});
