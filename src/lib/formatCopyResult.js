import { sortVideos } from "./sortVideos.js";

const NUMBER_FORMATTER = new Intl.NumberFormat("id-ID");

const LABEL_TEXT = {
  VIRAL: "VIRAL",
  LUMAYAN: "LUMAYAN",
  NORMAL: "NORMAL",
  DI_BAWAH_NORMAL: "DI BAWAH NORMAL",
  TIDAK_BISA_DIHITUNG: "TIDAK BISA DIHITUNG",
};

function formatScore(score) {
  return score === null ? "-" : `${score.toFixed(1)}x`;
}

export function formatCopyResult(tab, result) {
  const tabLabel = tab === "long" ? "Long Video" : "Shorts Video";
  const { stats, rows, recommendation } = result;
  const median =
    stats.median === null ? "-" : NUMBER_FORMATTER.format(stats.median);
  const top = stats.top
    ? `"${stats.top.title}" (${formatScore(stats.top.score)})`
    : "-";
  const topRows = sortVideos(rows, "score", "desc").slice(0, 5);
  const topLines =
    topRows.length === 0
      ? "Tidak ada video yang berhasil ditarik."
      : topRows
          .map(
            (video, index) =>
              `${index + 1}. ${video.title} - ${NUMBER_FORMATTER.format(video.views)} views - ${formatScore(video.score)} - ${LABEL_TEXT[video.label] ?? video.label}`,
          )
          .join("\n");

  return [
    `OUTLIER LAB - Hasil Cek (${tabLabel})`,
    `Median: ${median} views | Video dicek: ${stats.count}`,
    `Paling viral: ${top}`,
    "",
    "Top 5:",
    topLines,
    "",
    `Rekomendasi: ${recommendation.text}`,
  ].join("\n");
}
