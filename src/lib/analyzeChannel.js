import {
  CHANNEL_ANALYSIS_TEXT,
  MIN_AGE_DAYS,
  MIN_GROUP_SAMPLE,
  REDO_MIN_AGE_DAYS,
  SHORTS_MAX_SECONDS,
  THRESHOLDS,
} from "../config/rules.js";
import { calcViral, median } from "./calcViral.js";
import { parseDuration } from "./parseDuration.js";
import { detectPattern } from "./recommend.js";

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const VALID_WINDOW_KEYS = new Set(["all", "12m", "6m", "90d"]);

function requireDate(value, name) {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
    throw new TypeError(`${name} must be a valid Date`);
  }
}

function getDurationSeconds(video) {
  if (Number.isFinite(video.durationSeconds) && video.durationSeconds >= 0) {
    return video.durationSeconds;
  }

  return parseDuration(video.duration);
}

function startOfLocalDay(date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
}

function subtractCalendarMonths(date, months) {
  const day = date.getDate();
  const start = startOfLocalDay(date);
  start.setDate(1);
  start.setMonth(start.getMonth() - months);
  const lastDayOfMonth = new Date(
    start.getFullYear(),
    start.getMonth() + 1,
    0,
  ).getDate();
  start.setDate(Math.min(day, lastDayOfMonth));
  return start;
}

function subtractCalendarDays(date, days) {
  const start = startOfLocalDay(date);
  start.setDate(start.getDate() - days);
  return start;
}

function parsePublishedAt(video) {
  if (
    typeof video.publishedAt !== "string" ||
    video.publishedAt.trim() === ""
  ) {
    return null;
  }

  const timestamp = new Date(video.publishedAt).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
}

function compareNullableDescending(first, second) {
  if (first === null) {
    return second === null ? 0 : 1;
  }
  if (second === null) {
    return -1;
  }
  return second - first;
}

/**
 * @param {object[]} videos
 * @returns {{long: object[], shorts: object[]}}
 */
export function splitByType(videos) {
  return videos.reduce(
    (groups, video) => {
      const durationSeconds = getDurationSeconds(video);
      const group = durationSeconds <= SHORTS_MAX_SECONDS ? "shorts" : "long";
      groups[group].push(video);
      return groups;
    },
    { long: [], shorts: [] },
  );
}

/**
 * @param {object[]} videos
 * @param {'all'|'12m'|'6m'|'90d'} windowKey
 * @param {Date} now
 * @returns {object[]}
 */
export function filterByWindow(videos, windowKey, now) {
  requireDate(now, "now");
  if (!VALID_WINDOW_KEYS.has(windowKey)) {
    throw new RangeError("windowKey must be all, 12m, 6m, or 90d");
  }
  if (windowKey === "all") {
    return [...videos];
  }

  let start;
  if (windowKey === "12m") {
    start = subtractCalendarMonths(now, 12);
  } else if (windowKey === "6m") {
    start = subtractCalendarMonths(now, 6);
  } else {
    start = subtractCalendarDays(now, 90);
  }

  const startTimestamp = start.getTime();
  const nowTimestamp = now.getTime();
  return videos.filter((video) => {
    const publishedAt = parsePublishedAt(video);
    return (
      publishedAt !== null &&
      publishedAt >= startTimestamp &&
      publishedAt <= nowTimestamp
    );
  });
}

/**
 * @param {object} video
 * @param {Date} now
 * @returns {object}
 */
export function enrichVideo(video, now) {
  requireDate(now, "now");

  const durationSeconds = getDurationSeconds(video);
  const publishedAt = parsePublishedAt(video);
  const elapsedMilliseconds =
    publishedAt === null ? null : now.getTime() - publishedAt;
  const ageDays =
    elapsedMilliseconds === null || elapsedMilliseconds < 0
      ? null
      : elapsedMilliseconds / MILLISECONDS_PER_DAY;
  const views = Number.isFinite(video.views) ? video.views : 0;
  const likes = Number.isFinite(video.likes) ? video.likes : null;
  const isRunning = ageDays !== null && ageDays < MIN_AGE_DAYS;

  return {
    ...video,
    durationSeconds,
    ageDays,
    viewsPerDay: ageDays === null ? null : views / Math.max(ageDays, 1),
    engagement: likes === null || views <= 0 ? null : likes / views,
    isRunning,
    videoKind: durationSeconds <= SHORTS_MAX_SECONDS ? "shorts" : "long",
  };
}

function calculateTrend(eligibleVideos, now) {
  const recentStart = subtractCalendarDays(now, 90).getTime();
  const previousStart = subtractCalendarDays(
    new Date(recentStart),
    90,
  ).getTime();
  const nowTimestamp = now.getTime();

  const recent = eligibleVideos.filter((video) => {
    const publishedAt = parsePublishedAt(video);
    return (
      publishedAt !== null &&
      publishedAt >= recentStart &&
      publishedAt <= nowTimestamp
    );
  });
  const previous = eligibleVideos.filter((video) => {
    const publishedAt = parsePublishedAt(video);
    return (
      publishedAt !== null &&
      publishedAt >= previousStart &&
      publishedAt < recentStart
    );
  });
  const minimumTrendSample = THRESHOLDS.minSample;

  if (
    recent.length < minimumTrendSample ||
    previous.length < minimumTrendSample
  ) {
    return {
      status: "insufficient",
      message: CHANNEL_ANALYSIS_TEXT.TREND_INSUFFICIENT,
      recentMedian: null,
      previousMedian: null,
      changePercent: null,
      recentCount: recent.length,
      previousCount: previous.length,
    };
  }

  const recentMedian = median(recent.map((video) => video.views));
  const previousMedian = median(previous.map((video) => video.views));
  if (previousMedian === 0) {
    return {
      status: "insufficient",
      message: CHANNEL_ANALYSIS_TEXT.TREND_INSUFFICIENT,
      recentMedian,
      previousMedian,
      changePercent: null,
      recentCount: recent.length,
      previousCount: previous.length,
    };
  }

  return {
    status: "available",
    message: null,
    recentMedian,
    previousMedian,
    changePercent: ((recentMedian - previousMedian) / previousMedian) * 100,
    recentCount: recent.length,
    previousCount: previous.length,
  };
}

function calculatePatterns(eligibleRows) {
  const groups = new Map();
  for (const video of eligibleRows) {
    const pattern = detectPattern(video, video.videoKind);
    const group = groups.get(pattern) ?? [];
    group.push(video);
    groups.set(pattern, group);
  }

  return [...groups.entries()]
    .map(([pattern, videos]) => {
      const scores = videos
        .map((video) => video.score)
        .filter((score) => score !== null);
      const medianScore = median(scores);
      const viralCount = scores.filter(
        (score) => score >= THRESHOLDS.viral,
      ).length;
      const sampleSmall = videos.length < MIN_GROUP_SAMPLE;

      return {
        pattern,
        count: videos.length,
        medianScore,
        viralPercent:
          scores.length === 0 ? null : (viralCount / scores.length) * 100,
        sampleSmall,
        sampleLabel: sampleSmall ? CHANNEL_ANALYSIS_TEXT.SMALL_SAMPLE : null,
        action:
          videos.length >= MIN_GROUP_SAMPLE &&
          medianScore !== null &&
          medianScore < 1
            ? CHANNEL_ANALYSIS_TEXT.REDUCE_PATTERN
            : null,
      };
    })
    .sort((first, second) =>
      compareNullableDescending(first.medianScore, second.medianScore),
    );
}

function calculateCandidates(eligibleRows, outliers) {
  const videosWithLikes = eligibleRows.filter(
    (video) => video.likes !== null && video.likes !== undefined,
  ).length;
  const likesCoverage =
    eligibleRows.length === 0 ? 0 : videosWithLikes / eligibleRows.length;
  const canSuggestPackaging = likesCoverage >= 0.5;
  const medianEngagement = median(
    eligibleRows
      .map((video) => video.engagement)
      .filter((engagement) => engagement !== null),
  );
  const improveTitleThumbnail = canSuggestPackaging
    ? eligibleRows.filter(
        (video) =>
          video.ageDays >= REDO_MIN_AGE_DAYS &&
          video.score !== null &&
          video.score < 1 &&
          video.engagement !== null &&
          medianEngagement !== null &&
          video.engagement > medianEngagement,
      )
    : [];

  return {
    makeSimilar: outliers,
    improveTitleThumbnail,
    improveTitleThumbnailAvailable: canSuggestPackaging,
    likesCoverage,
    heuristicNotice: CHANNEL_ANALYSIS_TEXT.HEURISTIC,
  };
}

/**
 * Menganalisis satu kelompok video tanpa mengubah input.
 * @param {object[]} videos
 * @param {Date} now
 */
export function analyzeGroup(videos, now) {
  requireDate(now, "now");

  const enrichedVideos = videos.map((video) => enrichVideo(video, now));
  const eligibleVideos = enrichedVideos.filter(
    (video) => !video.isRunning && video.ageDays !== null,
  );
  const viralResult = calcViral(eligibleVideos);
  const scoresByVideo = new Map(
    viralResult.items.map((video, index) => [eligibleVideos[index], video]),
  );
  const rows = enrichedVideos.map((video) => {
    const scoredVideo = scoresByVideo.get(video);
    return {
      ...video,
      score: scoredVideo?.score ?? null,
      label: scoredVideo?.label ?? "TIDAK_BISA_DIHITUNG",
      pattern: detectPattern(video, video.videoKind),
    };
  });
  const eligibleRows = rows.filter(
    (video) => !video.isRunning && video.ageDays !== null,
  );
  const outliers = eligibleRows
    .filter((video) => video.score !== null && video.score >= THRESHOLDS.viral)
    .sort((first, second) => second.score - first.score)
    .slice(0, 5);
  const totalViews = eligibleRows.reduce(
    (total, video) => total + video.views,
    0,
  );
  const topCount = Math.ceil(eligibleRows.length * 0.1);
  const topViews = [...eligibleRows]
    .sort((first, second) => second.views - first.views)
    .slice(0, topCount)
    .reduce((total, video) => total + video.views, 0);
  const topShare =
    eligibleRows.length === 0 || totalViews === 0
      ? null
      : topViews / totalViews;
  const patterns = calculatePatterns(eligibleRows);
  const candidates = calculateCandidates(eligibleRows, outliers);
  const trend = calculateTrend(eligibleRows, now);
  const runningCount = rows.filter((video) => video.isRunning).length;
  const notices = [];

  if (eligibleRows.length < MIN_GROUP_SAMPLE) {
    notices.push(
      `${CHANNEL_ANALYSIS_TEXT.SMALL_SAMPLE} (n=${eligibleRows.length})`,
    );
  }
  if (runningCount > 0) {
    notices.push(
      `${runningCount} video ${CHANNEL_ANALYSIS_TEXT.RUNNING} dan tidak ikut hitungan.`,
    );
  }
  if (trend.status === "insufficient") {
    notices.push(CHANNEL_ANALYSIS_TEXT.TREND_INSUFFICIENT);
  }

  return {
    stats: {
      median: viralResult.median,
      average: viralResult.average,
      count: eligibleRows.length,
      totalCount: rows.length,
      runningCount,
    },
    rows,
    outliers,
    patterns,
    topShare,
    candidates,
    trend,
    notices,
  };
}
