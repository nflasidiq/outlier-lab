import { describe, expect, it } from "vitest";
import { detectPattern, recommend } from "../recommend.js";

describe("detectPattern", () => {
  it("detects film titles before checking duration", () => {
    expect(
      detectPattern(
        { title: "Alur Cerita Film X", durationSeconds: 7200 },
        "long",
      ),
    ).toBe("FILM");
  });

  it("detects episode titles before checking duration", () => {
    expect(
      detectPattern(
        { title: "Demon Slayer Episode 7", durationSeconds: 7200 },
        "long",
      ),
    ).toBe("PER_EPISODE");
  });

  it.each(["REPLAY highlights", "PARTY compilation"])(
    'does not match partial words in "%s"',
    (title) => {
      expect(detectPattern({ title }, "long")).toBe("UNKNOWN");
    },
  );

  it("detects a long video by duration on the Long tab", () => {
    expect(
      detectPattern({ title: "Recap cerita", durationSeconds: 5186 }, "long"),
    ).toBe("FULL_SEASON");
  });

  it("does not use the long-duration rule on the Shorts tab", () => {
    expect(
      detectPattern({ title: "Recap cerita", durationSeconds: 5186 }, "shorts"),
    ).toBe("UNKNOWN");
  });

  it.each(["FULL recap", "Marathon anime", "Recap 1 Jam", "Recap 90 Menit"])(
    'detects full-season title keyword in "%s"',
    (title) => {
      expect(detectPattern({ title }, "shorts")).toBe("FULL_SEASON");
    },
  );
});

describe("recommend", () => {
  it("returns NONE when no item reaches the viral threshold", () => {
    expect(recommend([{ title: "Recap", score: 2.99 }], "long")).toEqual({
      type: "NONE",
      text: "Belum ada yang meledak. Coba ganti hook judul, jangan langsung intro. Cek video yang skornya sekitar 1.5x, itu yang paling dekat viral.",
      basedOn: [],
    });
  });

  it("returns UNKNOWN when all top viral patterns are unrecognized", () => {
    const result = recommend([{ title: "Recap cerita", score: 4 }], "long");

    expect(result.type).toBe("UNKNOWN");
    expect(result.basedOn).toEqual(["Recap cerita"]);
  });

  it("chooses the most common pattern from the top three viral items", () => {
    const result = recommend(
      [
        { title: "Film X", score: 10 },
        { title: "Episode 1", score: 9 },
        { title: "Part 2", score: 8 },
        { title: "Marathon", score: 7 },
      ],
      "shorts",
    );

    expect(result.type).toBe("PER_EPISODE");
    expect(result.basedOn).toEqual(["Film X", "Episode 1", "Part 2"]);
  });

  it("uses the documented priority to break a tie", () => {
    const result = recommend(
      [
        { title: "Full recap", score: 4 },
        { title: "Episode 3", score: 3 },
      ],
      "shorts",
    );

    expect(result.type).toBe("FULL_SEASON");
  });

  it("does not change the original item order", () => {
    const items = [
      { title: "Episode 1", score: 3 },
      { title: "Episode 2", score: 8 },
    ];

    recommend(items, "long");

    expect(items.map((item) => item.score)).toEqual([3, 8]);
  });
});
