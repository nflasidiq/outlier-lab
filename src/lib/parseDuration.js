const DURATION_PATTERN =
  /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/;

export function parseDuration(iso) {
  if (typeof iso !== "string") {
    return 0;
  }

  const match = DURATION_PATTERN.exec(iso);
  if (!match) {
    return 0;
  }

  const [, days, hours, minutes, seconds] = match;
  const hasTime =
    hours !== undefined || minutes !== undefined || seconds !== undefined;

  if ((!days && !hasTime) || (iso.includes("T") && !hasTime)) {
    return 0;
  }

  const totalSeconds =
    Number(days || 0) * 86400 +
    Number(hours || 0) * 3600 +
    Number(minutes || 0) * 60 +
    Number(seconds || 0);

  return Number.isSafeInteger(totalSeconds) ? totalSeconds : 0;
}
