import { describe, expect, it } from "vitest";
import { formatCopyChannelResult } from "../formatCopyChannelResult.js";

describe("formatCopyChannelResult", () => {
  it("includes the channel filters, findings, skipped count, and quota estimate", () => {
    const channel = {
      title: "Channel Contoh",
      handle: "@contoh",
      videoCount: 250,
    };
    const video = {
      id: "video-1",
      title: "Video viral",
      views: 1200,
      score: 3,
    };
    const analysis = {
      stats: { count: 10, median: 100, average: 210 },
      patterns: [
        {
          pattern: "FILM",
          count: 3,
          medianScore: 1.2,
          viralPercent: 33.3,
          sampleSmall: false,
          action: null,
        },
      ],
      outliers: [video],
      topShare: 0.526,
      candidates: {
        makeSimilar: [video],
        improveTitleThumbnail: [],
        heuristicNotice: "Saran heuristik, bukan kepastian.",
      },
      trend: {
        status: "insufficient",
        recentCount: 2,
        previousCount: 4,
      },
    };
    const result = formatCopyChannelResult(channel, analysis, {
      windowKey: "90d",
      groupKey: "long",
      loaded: 50,
      skipped: 2,
      limit: 200,
    });

    expect(result).toContain("Channel: Channel Contoh (@contoh)");
    expect(result).toContain("Video Panjang | Rentang: 90 hari");
    expect(result).toContain("Video berhasil dimuat: 50 | Dilewati: 2");
    expect(result).toContain("Porsi views 10% teratas: 52.6%");
    expect(result).toContain("Saran heuristik, bukan kepastian.");
    expect(result).toContain("Perkiraan kuota: sampai 9 unit");
    expect(result).toContain("Data belum cukup");
    expect(result).not.toContain("pageToken");
  });
});
