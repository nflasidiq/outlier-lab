const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
]);

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

/**
 * @typedef {Object} ParsedLink
 * @property {string} id
 * @property {string} url
 * @property {boolean} isShortsUrl
 */

/**
 * @typedef {Object} InvalidLink
 * @property {string} line
 * @property {string} reason
 */

/**
 * @param {string} line
 * @returns {{ link: ParsedLink } | { invalid: InvalidLink }}
 */
function parseLine(line) {
  let url;

  try {
    const urlInput = /^[a-z][a-z\d+.-]*:\/\//i.test(line)
      ? line
      : `https://${line}`;
    url = new URL(urlInput);
  } catch {
    return {
      invalid: { line, reason: "Format link tidak valid." },
    };
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    return {
      invalid: { line, reason: "Link harus menggunakan HTTP atau HTTPS." },
    };
  }

  if (!ALLOWED_HOSTS.has(url.hostname)) {
    return {
      invalid: { line, reason: "Host link bukan YouTube." },
    };
  }

  const pathSegments = url.pathname.split("/").filter(Boolean);
  let id = null;
  let isShortsUrl = false;

  if (url.hostname === "youtu.be" && pathSegments.length === 1) {
    id = pathSegments[0];
  } else if (
    url.hostname !== "youtu.be" &&
    pathSegments.length === 1 &&
    pathSegments[0].toLowerCase() === "watch"
  ) {
    id = url.searchParams.get("v");
  } else if (url.hostname !== "youtu.be" && pathSegments.length === 2) {
    const route = pathSegments[0].toLowerCase();

    if (["shorts", "live", "embed"].includes(route)) {
      id = pathSegments[1];
      isShortsUrl = route === "shorts";
    }
  }

  if (id === null) {
    return {
      invalid: { line, reason: "Format link YouTube tidak didukung." },
    };
  }

  if (!VIDEO_ID_PATTERN.test(id)) {
    return {
      invalid: {
        line,
        reason: "ID video harus tepat 11 karakter.",
      },
    };
  }

  return {
    link: { id, url: line, isShortsUrl },
  };
}

/**
 * @param {string} rawText
 * @returns {{ valid: ParsedLink[], invalid: InvalidLink[], duplicatesRemoved: number }}
 */
export function parseLinks(rawText) {
  if (typeof rawText !== "string") {
    throw new TypeError("rawText must be a string");
  }

  const valid = [];
  const invalid = [];
  const seenIds = new Set();
  let duplicatesRemoved = 0;

  for (const rawLine of rawText.split(/\r\n|\n|\r/)) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }

    const result = parseLine(line);

    if ("invalid" in result) {
      invalid.push(result.invalid);
      continue;
    }

    if (seenIds.has(result.link.id)) {
      duplicatesRemoved += 1;
      continue;
    }

    seenIds.add(result.link.id);
    valid.push(result.link);
  }

  return { valid, invalid, duplicatesRemoved };
}
