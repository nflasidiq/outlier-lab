import { describe, expect, it } from "vitest";
import { sortVideos } from "../sortVideos.js";

describe("sortVideos", () => {
  const videos = [
    { id: "low", score: 1.2, views: 10, publishedAt: "2025-01-01" },
    { id: "high", score: 8, views: 100, publishedAt: "2025-03-01" },
    { id: "middle", score: 3, views: 50, publishedAt: "2025-02-01" },
  ];

  it("sorts descending and ascending without changing the source array", () => {
    expect(
      sortVideos(videos, "score", "desc").map((video) => video.id),
    ).toEqual(["high", "middle", "low"]);
    expect(sortVideos(videos, "views", "asc").map((video) => video.id)).toEqual(
      ["low", "middle", "high"],
    );
    expect(videos.map((video) => video.id)).toEqual(["low", "high", "middle"]);
  });

  it("sorts dates by time", () => {
    expect(
      sortVideos(videos, "publishedAt", "desc").map((video) => video.id),
    ).toEqual(["high", "middle", "low"]);
  });

  it("keeps unavailable values at the end in either direction", () => {
    const withMissingScore = [
      { id: "unknown", score: null },
      { id: "scored", score: 2 },
    ];

    expect(
      sortVideos(withMissingScore, "score", "asc").map((video) => video.id),
    ).toEqual(["scored", "unknown"]);
  });
});
