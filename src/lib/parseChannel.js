const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
]);

const HANDLE_PATTERN = /^@?([\p{L}\p{N}._-]{3,30})$/u;
const CHANNEL_ID_PATTERN = /^UC[A-Za-z0-9_-]{22}$/;
const USERNAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,49}$/;

const CHANNEL_LINK_MESSAGE =
  "Link /c/ belum bisa dipakai. Buka channel di YouTube, lalu salin link yang berawalan @ dari address bar.";
const VIDEO_LINK_MESSAGE = "Ini link video, pakai tab Long atau Shorts.";
const INVALID_INPUT_MESSAGE =
  "Format link atau handle channel tidak dikenali. Coba pakai link YouTube atau @handle.";

function parseError(error, message) {
  return { error, message };
}

function decodePathSegments(pathname) {
  try {
    return pathname
      .split("/")
      .filter(Boolean)
      .map((segment) => decodeURIComponent(segment));
  } catch {
    return null;
  }
}

function parseChannelPath(url) {
  const segments = decodePathSegments(url.pathname);
  if (!segments || segments.length === 0) {
    return parseError("INVALID_INPUT", INVALID_INPUT_MESSAGE);
  }

  if (url.hostname === "youtu.be") {
    return parseError("IS_VIDEO_LINK", VIDEO_LINK_MESSAGE);
  }

  const route = segments[0].toLowerCase();

  if (route === "c") {
    return parseError("UNSUPPORTED_CHANNEL_URL", CHANNEL_LINK_MESSAGE);
  }

  if (route === "watch" || ["shorts", "live", "embed"].includes(route)) {
    return parseError("IS_VIDEO_LINK", VIDEO_LINK_MESSAGE);
  }

  if (
    route.startsWith("@") &&
    (segments.length === 1 ||
      (segments.length === 2 && segments[1].toLowerCase() === "videos"))
  ) {
    const handleMatch = HANDLE_PATTERN.exec(segments[0]);
    if (handleMatch) {
      return { type: "handle", value: `@${handleMatch[1]}` };
    }

    return parseError("INVALID_INPUT", INVALID_INPUT_MESSAGE);
  }

  if (route === "channel" && segments.length === 2) {
    if (CHANNEL_ID_PATTERN.test(segments[1])) {
      return { type: "id", value: segments[1] };
    }

    return parseError("INVALID_INPUT", INVALID_INPUT_MESSAGE);
  }

  if (route === "user" && segments.length === 2) {
    if (USERNAME_PATTERN.test(segments[1])) {
      return { type: "username", value: segments[1] };
    }

    return parseError("INVALID_INPUT", INVALID_INPUT_MESSAGE);
  }

  return parseError("INVALID_INPUT", INVALID_INPUT_MESSAGE);
}

/**
 * Mengubah handle atau URL channel YouTube menjadi selector Worker.
 * @param {string} text
 * @returns {{type:'handle'|'id'|'username', value:string}|{error:string, message:string}}
 */
export function parseChannelInput(text) {
  if (typeof text !== "string" || text.trim() === "") {
    return parseError("INVALID_INPUT", INVALID_INPUT_MESSAGE);
  }

  const input = text.trim();
  const handleMatch = HANDLE_PATTERN.exec(input);
  if (input.startsWith("@") && handleMatch) {
    return { type: "handle", value: `@${handleMatch[1]}` };
  }

  let url;
  try {
    const urlInput = /^[a-z][a-z\d+.-]*:\/\//i.test(input)
      ? input
      : `https://${input}`;
    url = new URL(urlInput);
  } catch {
    return parseError("INVALID_INPUT", INVALID_INPUT_MESSAGE);
  }

  if (
    !["http:", "https:"].includes(url.protocol) ||
    !ALLOWED_HOSTS.has(url.hostname) ||
    url.username !== "" ||
    url.password !== "" ||
    url.port !== ""
  ) {
    return parseError("INVALID_INPUT", INVALID_INPUT_MESSAGE);
  }

  return parseChannelPath(url);
}
