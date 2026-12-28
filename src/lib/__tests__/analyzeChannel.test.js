import { describe, expect, it } from "vitest";
import {
  analyzeGroup,
  enrichVideo,
  filterByWindow,
  splitByType,
} from "../analyzeChannel.js";

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date(2026, 11, 28, 12);

function makeVideo({
  id,
  views = 100,
  daysAgo = 30,
  likes = null,
  duration = "PT5M",
  title = "Recap cerita",
}) {
  return {
    id,
    title,
    views,
    likes,
    duration,
    publishedAt:
      daysAgo === null
        ? "not-a-date"
        : new Date(NOW.getTime() - daysAgo * DAY).toISOString(),
  };
}

describe("splitByType", () => {
  it("uses the 180-second cutoff and does not change the input list", () => {
    const videos = [
      makeVideo({ id: "short", duration: "PT3M" }),
      makeVideo({ id: "long", duration: "PT181S" }),
    ];

    const result = splitByType(videos);

    expect(result.shorts.map(({ id }) => id)).toEqual(["short"]);
    expect(result.long.map(({ id }) => id)).toEqual(["long"]);
    expect(videos.map(({ id }) => id)).toEqual(["short", "long"]);
  });
});

describe("filterByWindow", () => {
  it("filters at the local calendar boundary using the supplied now", () => {
    const startOfTwelveMonths = new Date(2025, 11, 28, 0);
    const videos = [
      {
        id: "at-boundary",
        publishedAt: startOfTwelveMonths.toISOString(),
      },
      {
        id: "before-boundary",
        publishedAt: new Date(startOfTwelveMonths.getTime() - 1).toISOString(),
      },
      {
        id: "future",
        publishedAt: new Date(NOW.getTime() + 1).toISOString(),
      },
    ];

    expect(filterByWindow(videos, "12m", NOW).map(({ id }) => id)).toEqual([
      "at-boundary",
    ]);
    expect(filterByWindow(videos, "all", NOW)).toEqual(videos);
  });
});

describe("enrichVideo", () => {
  it("adds age, views per day, engagement, and the running flag", () => {
    const enriched = enrichVideo(
      makeVideo({ id: "new", views: 1000, likes: 20, daysAgo: 2.5 }),
      NOW,
    );

    expect(enriched.ageDays).toBeCloseTo(2.5);
    expect(enriched.viewsPerDay).toBe(400);
    expect(enriched.engagement).toBe(0.02);
    expect(enriched.isRunning).toBe(true);
  });
});

describe("analyzeGroup", () => {
  it("calculates the top ten percent share from the highest-viewed videos", () => {
    const videos = [
      makeVideo({ id: "hit", views: 1000 }),
      ...Array.from({ length: 9 }, (_, index) =>
        makeVideo({ id: `regular-${index}`, views: 100 }),
      ),
    ];

    const result = analyzeGroup(videos, NOW);

    expect(result.stats.median).toBe(100);
    expect(result.topShare).toBeCloseTo(1000 / 1900);
  });

  it("keeps videos younger than seven days visible but out of the median and outliers", () => {
    const videos = [
      makeVideo({ id: "new-hit", views: 100000, daysAgo: 2 }),
      makeVideo({ id: "older", views: 100, daysAgo: 30 }),
    ];

    const result = analyzeGroup(videos, NOW);

    expect(result.stats.median).toBe(100);
    expect(result.stats.count).toBe(1);
    expect(result.rows.find(({ id }) => id === "new-hit")).toMatchObject({
      isRunning: true,
      score: null,
    });
    expect(result.outliers).toEqual([]);
  });

  it("keeps invalid or future dates visible but excludes them from statistics", () => {
    const videos = [
      makeVideo({ id: "invalid-date", views: 100000, daysAgo: null }),
      makeVideo({ id: "future-date", views: 50000, daysAgo: -1 }),
      makeVideo({ id: "eligible", views: 100, daysAgo: 30 }),
    ];

    const result = analyzeGroup(videos, NOW);

    expect(result.stats.median).toBe(100);
    expect(result.stats.count).toBe(1);
    expect(result.rows).toHaveLength(3);
    expect(
      result.rows
        .filter(({ id }) => id !== "eligible")
        .map(({ ageDays, score, viewsPerDay }) => [
          ageDays,
          score,
          viewsPerDay,
        ]),
    ).toEqual([
      [null, null, null],
      [null, null, null],
    ]);
  });

  it("shows insufficient trend data when either period has fewer than five videos", () => {
    const recent = Array.from({ length: 4 }, (_, index) =>
      makeVideo({ id: `recent-${index}`, daysAgo: 20 + index }),
    );
    const previous = Array.from({ length: 4 }, (_, index) =>
      makeVideo({ id: `previous-${index}`, daysAgo: 110 + index }),
    );

    const result = analyzeGroup([...recent, ...previous], NOW);

    expect(result.trend.message).toBe("data belum cukup");
    expect(result.trend.recentCount).toBe(4);
    expect(result.trend.previousCount).toBe(4);
  });

  it("suggests packaging changes only when age, score, and engagement qualify", () => {
    const videos = [
      makeVideo({ id: "candidate", views: 50, likes: 20, daysAgo: 30 }),
      ...Array.from({ length: 4 }, (_, index) =>
        makeVideo({
          id: `baseline-${index}`,
          views: 100,
          likes: 1,
          daysAgo: 40 + index,
        }),
      ),
    ];

    const result = analyzeGroup(videos, NOW);

    expect(result.candidates.improveTitleThumbnail.map(({ id }) => id)).toEqual(
      ["candidate"],
    );
    expect(result.candidates.improveTitleThumbnailAvailable).toBe(true);
  });

  it("does not suggest packaging changes when fewer than half have likes data", () => {
    const videos = [
      makeVideo({ id: "candidate", views: 50, likes: 20, daysAgo: 30 }),
      makeVideo({ id: "with-likes", views: 100, likes: 1, daysAgo: 40 }),
      ...Array.from({ length: 3 }, (_, index) =>
        makeVideo({
          id: `without-likes-${index}`,
          views: 100,
          likes: null,
          daysAgo: 50 + index,
        }),
      ),
    ];

    const result = analyzeGroup(videos, NOW);

    expect(result.candidates.likesCoverage).toBe(0.4);
    expect(result.candidates.improveTitleThumbnailAvailable).toBe(false);
    expect(result.candidates.improveTitleThumbnail).toEqual([]);
  });

  it("marks a pattern with fewer than three videos as a small sample", () => {
    const result = analyzeGroup(
      [
        makeVideo({ id: "episode-1", title: "Episode 1", views: 100 }),
        makeVideo({ id: "episode-2", title: "Episode 2", views: 100 }),
      ],
      NOW,
    );

    expect(result.patterns).toContainEqual(
      expect.objectContaining({
        pattern: "PER_EPISODE",
        count: 2,
        sampleSmall: true,
        sampleLabel: "sampel kecil",
      }),
    );
  });
});
