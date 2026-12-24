import { CHUNK_SIZE } from "../config/rules.js";

const ERROR_MESSAGES = {
  INVALID_IDS: "Ada link yang tidak bisa dibaca. Coba cek lagi.",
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
