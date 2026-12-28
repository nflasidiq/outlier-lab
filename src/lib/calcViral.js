import { THRESHOLDS } from "../config/rules.js";

/**
 * @typedef {'VIRAL'|'LUMAYAN'|'NORMAL'|'DI_BAWAH_NORMAL'|'TIDAK_BISA_DIHITUNG'} Label
 */

/**
 * @param {number[]} numbers
 * @returns {number|null}
 */
export function median(numbers) {
  if (numbers.length === 0) {
    return null;
  }

  const sortedNumbers = [...numbers].sort((first, second) => first - second);
  const middleIndex = Math.floor(sortedNumbers.length / 2);

  if (sortedNumbers.length % 2 === 1) {
    return sortedNumbers[middleIndex];
  }

  return (sortedNumbers[middleIndex - 1] + sortedNumbers[middleIndex]) / 2;
}

/**
 * @param {number|null} score
 * @returns {Label}
 */
export function getLabel(score) {
  if (score === null || !Number.isFinite(score)) {
    return "TIDAK_BISA_DIHITUNG";
  }

  if (score >= THRESHOLDS.viral) {
    return "VIRAL";
  }

  if (score >= THRESHOLDS.decent) {
    return "LUMAYAN";
  }

  if (score >= THRESHOLDS.normal) {
    return "NORMAL";
  }

  return "DI_BAWAH_NORMAL";
}

/**
 * @param {{views: number}[]} items
 * @returns {{
 *   median: number|null,
 *   average: number,
 *   items: ({views: number, score: number|null, label: Label} & Object)[]
 * }}
 */
export function calcViral(items) {
  const views = items.map((item) => item.views);
  const medianViews = median(views);
  const average =
    views.length === 0
      ? 0
      : views.reduce((total, viewCount) => total + viewCount, 0) / views.length;

  const scoredItems = items.map((item) => {
    const score =
      medianViews === null || medianViews === 0
        ? null
        : item.views / medianViews;

    return {
      ...item,
      score,
      label: getLabel(score),
    };
  });

  return {
    median: medianViews,
    average,
    items: scoredItems,
  };
}
