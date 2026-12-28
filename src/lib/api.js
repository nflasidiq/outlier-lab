import { CHUNK_SIZE } from "../config/rules.js";

const ERROR_MESSAGES = {
  INVALID_IDS: "Ada link yang tidak bisa dibaca. Coba cek lagi.",
  INVALID_PARAMS:
    "Format permintaan channel tidak valid. Periksa link channel lalu coba lagi.",
  CHANNEL_NOT_FOUND: "Channel tidak ditemukan. Periksa link atau handle-nya.",
  METHOD_NOT_ALLOWED: "Metode permintaan tidak diizinkan.",
  NOT_FOUND: "Endpoint tidak ditemukan.",
  INVALID_INPUT:
    "Format link atau handle channel tidak dikenali. Coba pakai link YouTube atau @handle.",
  UNSUPPORTED_CHANNEL_URL:
    "Link /c/ belum bisa dipakai. Buka channel di YouTube, lalu salin link yang berawalan @ dari address bar.",
  IS_VIDEO_LINK: "Ini link video, pakai tab Long atau Shorts.",
  SERVER_MISCONFIGURED: "Server belum siap. Coba lagi nanti.",
  QUOTA_EXCEEDED: "Kuota harian habis. Coba lagi besok.",
  UPSTREAM_ERROR: "Server lagi sibuk. Coba lagi sebentar lagi.",
  NETWORK_ERROR: "Koneksi bermasalah. Cek internet-mu.",
};

export class ApiError extends Error {
  constructor(code) {
    super(getApiErrorMessage(code));
    this.name = "ApiError";
    this.code = code;
  }
}

/**
 * @param {string} code
 * @returns {string}
 */
export function getApiErrorMessage(code) {
  return Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, code)
    ? ERROR_MESSAGES[code]
    : "Server lagi sibuk. Coba lagi sebentar lagi.";
}

/**
 * @param {string[]} ids
 * @returns {Promise<{items: object[], missingIds: string[]}>}
 */
export async function fetchVideos(ids) {
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) {
    throw new ApiError("INVALID_IDS");
  }

  if (ids.length === 0) {
    return { items: [], missingIds: [] };
  }

  const chunks = [];
  for (let index = 0; index < ids.length; index += CHUNK_SIZE) {
    chunks.push(ids.slice(index, index + CHUNK_SIZE));
  }

  const responses = await Promise.all(
    chunks.map(async (chunk) => {
      const params = new URLSearchParams({ ids: chunk.join(",") });
      let response;

      try {
        response = await fetch(`/api/videos?${params}`);
      } catch {
        throw new ApiError("NETWORK_ERROR");
      }

      let body;
      try {
        body = await response.json();
      } catch {
        throw new ApiError("UPSTREAM_ERROR");
      }

      if (!response.ok) {
        const code = body?.error?.code;
        throw new ApiError(typeof code === "string" ? code : "UPSTREAM_ERROR");
      }

      if (!Array.isArray(body?.items) || !Array.isArray(body?.missingIds)) {
        throw new ApiError("UPSTREAM_ERROR");
      }

      return body;
    }),
  );

  return {
    items: responses.flatMap((response) => response.items),
    missingIds: responses.flatMap((response) => response.missingIds),
  };
}

async function fetchChannelJson(url, signal) {
  let response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }
    throw new ApiError("NETWORK_ERROR");
  }

  let body;
  try {
    body = await response.json();
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }
    throw new ApiError("UPSTREAM_ERROR");
  }

  if (!response.ok) {
    const code = body?.error?.code;
    throw new ApiError(typeof code === "string" ? code : "UPSTREAM_ERROR");
  }

  return body;
}

/**
 * @param {{type: 'handle'|'id'|'username', value: string}} parsed
 * @param {AbortSignal} [signal]
 */
export async function fetchChannel(parsed, signal) {
  const selectorNames = {
    handle: "handle",
    id: "id",
    username: "username",
  };
  const selectorName = selectorNames[parsed?.type];
  if (
    !selectorName ||
    typeof parsed.value !== "string" ||
    parsed.value.trim() === ""
  ) {
    throw new ApiError("INVALID_PARAMS");
  }

  const params = new URLSearchParams({ [selectorName]: parsed.value });
  const body = await fetchChannelJson(`/api/channel?${params}`, signal);
  if (!body?.channel || typeof body.channel.id !== "string") {
    throw new ApiError("UPSTREAM_ERROR");
  }

  return body.channel;
}

/**
 * @param {{playlistId: string, pageToken?: string|null}} request
 * @param {AbortSignal} [signal]
 */
export async function fetchChannelVideos({ playlistId, pageToken }, signal) {
  if (
    typeof playlistId !== "string" ||
    playlistId.trim() === "" ||
    (pageToken !== undefined &&
      pageToken !== null &&
      typeof pageToken !== "string")
  ) {
    throw new ApiError("INVALID_PARAMS");
  }

  const params = new URLSearchParams({ playlistId });
  if (pageToken !== undefined && pageToken !== null) {
    params.set("pageToken", pageToken);
  }

  const body = await fetchChannelJson(
    `/api/channel-videos?${params}`,
    signal,
  );
  if (
    !Array.isArray(body?.items) ||
    body.items.some((item) => typeof item?.id !== "string") ||
    (body.nextPageToken !== null &&
      typeof body.nextPageToken !== "string") ||
    !Number.isInteger(body.skipped) ||
    body.skipped < 0
  ) {
    throw new ApiError("UPSTREAM_ERROR");
  }

  return {
    items: body.items,
    nextPageToken: body.nextPageToken,
    skipped: body.skipped,
  };
}
