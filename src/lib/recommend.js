import {
  FULL_SEASON_MIN_SECONDS,
  KEYWORDS,
  RECOMMENDATION_TEXT,
  THRESHOLDS,
} from "../config/rules.js";

/**
 * @typedef {'FULL_SEASON'|'PER_EPISODE'|'FILM'|'UNKNOWN'} Pattern
 */

const PATTERN_PRIORITY = ["FULL_SEASON", "PER_EPISODE", "FILM"];

function hasWholeKeyword(title, keywords) {
  return keywords.some((keyword) =>
    new RegExp(`\\b${keyword}\\b`, "i").test(title),
  );
}

/**
 * @param {{title?: string, durationSeconds?: number}} item
 * @param {'long'|'shorts'} tab
 * @returns {Pattern}
 */
export function detectPattern(item, tab) {
  const title = typeof item.title === "string" ? item.title : "";

  if (hasWholeKeyword(title, KEYWORDS.film)) {
    return "FILM";
  }

  if (KEYWORDS.episodeRegex.test(title)) {
    return "PER_EPISODE";
  }

  if (tab === "long" && item.durationSeconds >= FULL_SEASON_MIN_SECONDS) {
    return "FULL_SEASON";
  }

  if (hasWholeKeyword(title, KEYWORDS.fullSeason)) {
    return "FULL_SEASON";
  }

  return "UNKNOWN";
}

/**
 * @param {{title: string, score: number|null, durationSeconds?: number}[]} scoredItems
 * @param {'long'|'shorts'} tab
 * @returns {{type: Pattern|'NONE', text: string, basedOn: string[]}}
 */
export function recommend(scoredItems, tab) {
  const topItems = scoredItems
    .filter((item) => item.score >= THRESHOLDS.viral)
    .sort((first, second) => second.score - first.score)
    .slice(0, 3);

  if (topItems.length === 0) {
    return {
      type: "NONE",
      text: RECOMMENDATION_TEXT.NONE,
      basedOn: [],
    };
  }

  const patternCounts = new Map();
  for (const item of topItems) {
    const pattern = detectPattern(item, tab);
    if (pattern !== "UNKNOWN") {
      patternCounts.set(pattern, (patternCounts.get(pattern) ?? 0) + 1);
    }
  }

  if (patternCounts.size === 0) {
    return {
      type: "UNKNOWN",
      text: RECOMMENDATION_TEXT.UNKNOWN,
      basedOn: topItems.map((item) => item.title),
    };
  }

  const winningCount = Math.max(...patternCounts.values());
  const winningPattern = PATTERN_PRIORITY.find(
    (pattern) => patternCounts.get(pattern) === winningCount,
  );

  return {
    type: winningPattern,
    text: RECOMMENDATION_TEXT[winningPattern],
    basedOn: topItems.map((item) => item.title),
  };
}
