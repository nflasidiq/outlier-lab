function getSortValue(video, sortKey) {
  const value = video[sortKey];
  if (sortKey === "publishedAt") {
    const timestamp = Date.parse(value);
    return Number.isNaN(timestamp) ? null : timestamp;
  }

  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function sortVideos(videos, sortKey, direction) {
  const directionMultiplier = direction === "asc" ? 1 : -1;

  return [...videos].sort((first, second) => {
    const firstValue = getSortValue(first, sortKey);
    const secondValue = getSortValue(second, sortKey);

    if (firstValue === null) {
      return secondValue === null ? 0 : 1;
    }
    if (secondValue === null) {
      return -1;
    }

    return (firstValue - secondValue) * directionMultiplier;
  });
}
