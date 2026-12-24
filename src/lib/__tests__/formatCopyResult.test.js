import { describe, expect, it } from "vitest";
import { formatCopyResult } from "../formatCopyResult.js";

describe("formatCopyResult", () => {
  it("creates a readable summary with the five highest-scoring videos", () => {
    const result = formatCopyResult("long", {
      stats: {
        median: 20000,
        count: 6,
        top: { title: "Video viral", score: 20 },
      },
      rows: [
        { title: "Video normal", views: 20000, score: 1, label: "NORMAL" },
        { title: "Video viral", views: 400000, score: 20, label: "VIRAL" },
        { title: "Video 2", views: 80000, score: 4, label: "VIRAL" },
        { title: "Video 3", views: 60000, score: 3, label: "VIRAL" },
        { title: "Video 4", views: 50000, score: 2.5, label: "LUMAYAN" },
        { title: "Video 5", views: 40000, score: 2, label: "LUMAYAN" },
      ],
      recommendation: { text: "Pola FILM menang!" },
    });

    expect(result).toContain("OUTLIER LAB - Hasil Cek (Long Video)");
    expect(result).toContain("Median: 20.000 views | Video dicek: 6");
    expect(result).toContain('Paling viral: "Video viral" (20.0x)');
    expect(result).toContain("5. Video 5 - 40.000 views - 2.0x - LUMAYAN");
    expect(result).not.toContain("Video normal -");
    expect(result).toContain("Rekomendasi: Pola FILM menang!");
  });

  it("handles a Shorts result without available scores", () => {
    const result = formatCopyResult("shorts", {
      stats: { median: null, count: 0, top: null },
      rows: [],
      recommendation: { text: "Belum ada yang meledak." },
    });

    expect(result).toContain("OUTLIER LAB - Hasil Cek (Shorts Video)");
    expect(result).toContain("Median: - views | Video dicek: 0");
    expect(result).toContain("Tidak ada video yang berhasil ditarik.");
  });
});
