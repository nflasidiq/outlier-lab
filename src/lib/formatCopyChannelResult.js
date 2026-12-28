const NUMBER_FORMATTER = new Intl.NumberFormat("id-ID");

const WINDOW_LABELS = {
  all: "Semua",
  "12m": "12 bulan",
  "6m": "6 bulan",
  "90d": "90 hari",
};

const GROUP_LABELS = {
  long: "Video Panjang",
  shorts: "Shorts",
};

function formatNumber(value) {
  return value === null || value === undefined
    ? "-"
    : NUMBER_FORMATTER.format(value);
}

function formatPercent(value) {
  return value === null || value === undefined
    ? "-"
    : `${value.toFixed(1)}%`;
}

function formatScore(value) {
  return value === null || value === undefined ? "-" : `${value.toFixed(1)}x`;
}

function videoLine(video, index) {
  return `${index + 1}. ${video.title} — ${formatNumber(video.views)} views — ${formatScore(video.score)}`;
}

function estimateQuota(channel, options) {
  const requestedLimit = Number.isFinite(options.limit) ? options.limit : 200;
  const channelCount = Number.isFinite(channel.videoCount)
    ? Math.max(0, channel.videoCount)
    : requestedLimit;
  return 1 + 2 * Math.ceil(Math.min(requestedLimit, channelCount) / 50);
}

/**
 * Membuat hasil channel dalam teks biasa untuk clipboard.
 * @param {object} channel
 * @param {object} analysis
 * @param {{windowKey: string, groupKey: string, loaded: number, skipped: number, limit: number}} options
 */
export function formatCopyChannelResult(channel, analysis, options) {
  const { stats, patterns, outliers, topShare, candidates, trend } = analysis;
  const group = GROUP_LABELS[options.groupKey] ?? options.groupKey;
  const window = WINDOW_LABELS[options.windowKey] ?? options.windowKey;
  const topSharePercent = topShare === null ? null : topShare * 100;
  const bestPatterns = patterns.length
    ? patterns.map(
        (item) =>
          `- ${item.pattern}: ${item.count} video, median skor ${formatScore(item.medianScore)}, viral ${formatPercent(item.viralPercent)}${item.sampleSmall ? " (sampel kecil)" : ""}${item.action ? `; saran ${item.action}` : ""}`,
      )
    : ["- Belum ada pola yang bisa dinilai."];
  const outlierLines = outliers.length
    ? outliers.map(videoLine)
    : ["- Tidak ada outlier."];
  const similarLines = candidates.makeSimilar.length
    ? candidates.makeSimilar.map(videoLine)
    : ["- Tidak ada kandidat."];
  const improveLines = candidates.improveTitleThumbnail.length
    ? candidates.improveTitleThumbnail.map(videoLine)
    : ["- Tidak ada kandidat."];
  const trendText =
    trend.status === "available"
      ? `90 hari terakhir: median ${formatNumber(trend.recentMedian)} (n=${trend.recentCount}); 90 hari sebelumnya: median ${formatNumber(trend.previousMedian)} (n=${trend.previousCount}); perubahan ${formatPercent(trend.changePercent)}.`
      : `Data belum cukup (90 hari terakhir n=${trend.recentCount}; 90 hari sebelumnya n=${trend.previousCount}).`;
  const handle = channel.handle ? ` (${channel.handle})` : "";

  return [
    "OUTLIER LAB — Hasil Analisis Channel",
    `Channel: ${channel.title}${handle}`,
    `Kelompok: ${group} | Rentang: ${window}`,
    `Video berhasil dimuat: ${formatNumber(options.loaded)} | Dilewati: ${formatNumber(options.skipped)}`,
    "",
    `Ringkasan (sampel n=${stats.count}):`,
    `- Median views: ${formatNumber(stats.median)}`,
    `- Rata-rata views: ${formatNumber(stats.average)}`,
    `- Porsi views 10% teratas: ${formatPercent(topSharePercent)}`,
    "",
    "Pola terbaik:",
    ...bestPatterns,
    "",
    "Outlier:",
    ...outlierLines,
    "",
    `${candidates.heuristicNotice}`,
    "Buat yang serupa:",
    ...similarLines,
    "Perbaiki judul/thumbnail:",
    ...improveLines,
    "",
    `Tren: ${trendText}`,
    `Perkiraan kuota: sampai ${formatNumber(estimateQuota(channel, options))} unit (aktual bisa lebih rendah).`,
  ].join("\n");
}
