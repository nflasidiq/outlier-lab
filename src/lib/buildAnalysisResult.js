import { SHORTS_MAX_SECONDS, THRESHOLDS } from "../config/rules.js";
import { calcViral } from "./calcViral.js";
import { parseDuration } from "./parseDuration.js";
import { detectPattern, recommend } from "./recommend.js";

/**
 * @param {{
 *   validLinks: {id: string, url: string, isShortsUrl: boolean}[],
 *   invalidLinks: {line: string, reason: string}[],
 *   duplicatesRemoved: number,
 *   truncatedCount: number,
 *   apiResult: {items: object[], missingIds: string[]},
 *   tab: "long"|"shorts"
 * }} input
 */
export function buildAnalysisResult({
  validLinks,
  invalidLinks,
  duplicatesRemoved,
  truncatedCount,
  apiResult,
  tab,
}) {
  const linksById = new Map(validLinks.map((link) => [link.id, link]));
  const videos = apiResult.items.map((video) => {
    const link = linksById.get(video.id);
    if (!link) {
      throw new Error("Respons API berisi ID video yang tidak diminta.");
    }

    const durationSeconds = parseDuration(video.duration);
    const warnings = [];

    if (
      tab === "long" &&
      (link.isShortsUrl || durationSeconds <= SHORTS_MAX_SECONDS)
    ) {
      warnings.push("SHORTS_IN_LONG_TAB");
    } else if (
      tab === "shorts" &&
      !link.isShortsUrl &&
      durationSeconds > SHORTS_MAX_SECONDS
    ) {
      warnings.push("LONG_IN_SHORTS_TAB");
    }

    return {
      ...video,
      url: link.url,
      durationSeconds,
      isShortsUrl: link.isShortsUrl,
      warnings,
    };
  });

  const { median, average, items: scoredVideos } = calcViral(videos);
  const rows = scoredVideos.map((video) => ({
    ...video,
    pattern: detectPattern(video, tab),
  }));
  const top =
    [...rows]
      .filter((video) => video.score !== null)
      .sort((first, second) => second.score - first.score)[0] ?? null;

  const missing = apiResult.missingIds.map((id) => ({
    id,
    url: linksById.get(id)?.url ?? `https://www.youtube.com/watch?v=${id}`,
  }));

  const notices = [];
  if (duplicatesRemoved > 0) {
    notices.push({
      level: "info",
      text: `${duplicatesRemoved} link duplikat dihapus.`,
    });
  }
  if (invalidLinks.length > 0) {
    notices.push({
      level: "warning",
      text: `${invalidLinks.length} link tidak valid dan tidak ikut dianalisis.`,
    });
  }
  if (truncatedCount > 0) {
    notices.push({
      level: "warning",
      text: `${truncatedCount} link melebihi batas dan tidak ikut dianalisis.`,
    });
  }
  if (missing.length > 0) {
    notices.push({
      level: "warning",
      text: `${missing.length} video tidak bisa ditarik (private/dihapus).`,
    });
  }
  if (rows.length < THRESHOLDS.minSample) {
    notices.push({
      level: "warning",
      text: "Sampel terlalu sedikit, hasil kurang akurat.",
    });
  }
  if (rows.length === 1) {
    notices.push({
      level: "warning",
      text: "Hanya 1 video berhasil ditarik; skornya selalu 1.0x dan rekomendasi kurang bermakna.",
    });
  }

  const wrongTabCount = rows.filter(
    (video) => video.warnings.length > 0,
  ).length;
  if (wrongTabCount > 0) {
    notices.push({
      level: "warning",
      text:
        tab === "long"
          ? `${wrongTabCount} video kemungkinan Shorts. Pindah ke Tab Shorts ya.`
          : `${wrongTabCount} video kemungkinan video panjang. Pindah ke Tab Long ya.`,
    });
  }

  return {
    stats: {
      median,
      average,
      count: rows.length,
      top,
    },
    rows,
    missing,
    invalid: invalidLinks,
    duplicatesRemoved,
    recommendation: recommend(rows, tab),
    notices,
  };
}
