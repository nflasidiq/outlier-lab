const YOUTUBE_API_BASE_URL = "https://www.googleapis.com/youtube/v3";
const MAX_IDS_PER_REQUEST = 50;
const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const CHANNEL_ID_PATTERN = /^UC[A-Za-z0-9_-]{22}$/;
const HANDLE_PATTERN = /^@?([\p{L}\p{N}._-]{3,30})$/u;
const USERNAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,49}$/;
const PLAYLIST_ID_PATTERN = /^[A-Za-z0-9_-]{10,64}$/;
const PAGE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{1,200}$/;
const CACHE_HEADERS = { "Cache-Control": "public, max-age=300" };

function jsonResponse(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...headers,
    },
  });
}

function errorResponse(status, code, message, headers) {
  return jsonResponse({ error: { code, message } }, status, headers);
}

function toCount(value) {
  if (value === undefined || value === null) {
    return null;
  }

  const count = Number(value);
  return Number.isFinite(count) ? count : null;
}

function normalizeVideo(video) {
  const snippet = video.snippet ?? {};
  const statistics = video.statistics ?? {};
  const contentDetails = video.contentDetails ?? {};
  const thumbnails = snippet.thumbnails ?? {};

  return {
    id: video.id,
    title: snippet.title ?? "",
    thumbnail: thumbnails.medium?.url ?? thumbnails.default?.url ?? "",
    publishedAt: snippet.publishedAt ?? "",
    views: toCount(statistics.viewCount) ?? 0,
    likes: toCount(statistics.likeCount),
    comments: toCount(statistics.commentCount),
    duration: contentDetails.duration ?? "",
  };
}

function isQuotaExceeded(data) {
  const errors = data?.error?.errors;
  return (
    Array.isArray(errors) &&
    errors.some(
      (error) =>
        error.reason === "quotaExceeded" ||
        error.reason === "dailyLimitExceeded",
    )
  );
}

async function fetchYouTubeJson(resource, parameters, env) {
  const apiKey = env?.YOUTUBE_API_KEY;
  if (typeof apiKey !== "string" || apiKey.trim() === "") {
    return {
      error: errorResponse(
        500,
        "SERVER_MISCONFIGURED",
        "Konfigurasi server belum siap.",
      ),
    };
  }

  const params = new URLSearchParams(parameters);
  params.set("key", apiKey);

  let upstreamResponse;
  try {
    upstreamResponse = await fetch(
      `${YOUTUBE_API_BASE_URL}/${resource}?${params}`,
    );
  } catch {
    return {
      error: errorResponse(
        502,
        "UPSTREAM_ERROR",
        "YouTube API tidak dapat dihubungi.",
      ),
    };
  }

  let data;
  try {
    data = await upstreamResponse.json();
  } catch {
    return {
      error: errorResponse(
        502,
        "UPSTREAM_ERROR",
        "YouTube API mengirim respons yang tidak valid.",
      ),
    };
  }

  if (!upstreamResponse.ok) {
    if (upstreamResponse.status === 403 && isQuotaExceeded(data)) {
      return {
        error: errorResponse(
          503,
          "QUOTA_EXCEEDED",
          "Kuota YouTube API habis.",
        ),
      };
    }

    return {
      error: errorResponse(
        502,
        "UPSTREAM_ERROR",
        "YouTube API tidak dapat memproses permintaan.",
      ),
    };
  }

  return { data };
}

async function fetchNormalizedVideos(ids, env) {
  const result = await fetchYouTubeJson(
    "videos",
    new URLSearchParams({
      part: "snippet,statistics,contentDetails",
      id: ids.join(","),
    }),
    env,
  );

  if (result.error) {
    return result;
  }

  if (
    !Array.isArray(result.data.items) ||
    result.data.items.some((video) => typeof video?.id !== "string")
  ) {
    return {
      error: errorResponse(
        502,
        "UPSTREAM_ERROR",
        "YouTube API mengirim respons yang tidak valid.",
      ),
    };
  }

  return { items: result.data.items.map(normalizeVideo) };
}

async function getVideos(request, env) {
  const rawIds = new URL(request.url).searchParams.get("ids");
  const requestedIds = rawIds === null ? [] : rawIds.split(",");

  if (
    requestedIds.length === 0 ||
    requestedIds.length > MAX_IDS_PER_REQUEST ||
    requestedIds.some((id) => !VIDEO_ID_PATTERN.test(id))
  ) {
    return errorResponse(400, "INVALID_IDS", "Format ID video tidak valid.");
  }

  const ids = [...new Set(requestedIds)];
  const result = await fetchNormalizedVideos(ids, env);
  if (result.error) {
    return result.error;
  }

  const returnedIds = new Set(result.items.map((item) => item.id));
  const missingIds = ids.filter((id) => !returnedIds.has(id));

  return jsonResponse({ items: result.items, missingIds });
}

function getSingleQueryParameter(searchParams, allowedNames) {
  const entries = [...searchParams.entries()];
  if (
    entries.length !== 1 ||
    !allowedNames.includes(entries[0][0]) ||
    entries[0][1] === ""
  ) {
    return null;
  }

  return { name: entries[0][0], value: entries[0][1] };
}

async function getChannel(request, env) {
  const url = new URL(request.url);
  const selector = getSingleQueryParameter(url.searchParams, [
    "handle",
    "id",
    "username",
  ]);

  if (!selector) {
    return errorResponse(
      400,
      "INVALID_PARAMS",
      "Parameter permintaan channel tidak valid.",
    );
  }

  let selectorName;
  let selectorValue;

  if (selector.name === "handle") {
    const handleMatch = HANDLE_PATTERN.exec(selector.value);
    if (!handleMatch) {
      return errorResponse(
        400,
        "INVALID_PARAMS",
        "Parameter permintaan channel tidak valid.",
      );
    }

    selectorName = "forHandle";
    selectorValue = `@${handleMatch[1]}`;
  } else if (selector.name === "id") {
    if (!CHANNEL_ID_PATTERN.test(selector.value)) {
      return errorResponse(
        400,
        "INVALID_PARAMS",
        "Parameter permintaan channel tidak valid.",
      );
    }

    selectorName = "id";
    selectorValue = selector.value;
  } else {
    if (!USERNAME_PATTERN.test(selector.value)) {
      return errorResponse(
        400,
        "INVALID_PARAMS",
        "Parameter permintaan channel tidak valid.",
      );
    }

    selectorName = "forUsername";
    selectorValue = selector.value;
  }

  const result = await fetchYouTubeJson(
    "channels",
    new URLSearchParams({
      part: "snippet,statistics,contentDetails",
      maxResults: "1",
      [selectorName]: selectorValue,
    }),
    env,
  );
  if (result.error) {
    return result.error;
  }

  if (!Array.isArray(result.data.items)) {
    return errorResponse(
      502,
      "UPSTREAM_ERROR",
      "YouTube API mengirim respons yang tidak valid.",
    );
  }

  if (result.data.items.length === 0) {
    return errorResponse(
      404,
      "CHANNEL_NOT_FOUND",
      "Channel tidak ditemukan.",
    );
  }

  const channelData = result.data.items[0];
  const id = channelData?.id;
  const snippet = channelData?.snippet ?? {};
  const statistics = channelData?.statistics ?? {};
  const contentDetails = channelData?.contentDetails ?? {};
  const uploadsPlaylistId = contentDetails.relatedPlaylists?.uploads;

  if (
    typeof id !== "string" ||
    !CHANNEL_ID_PATTERN.test(id) ||
    typeof uploadsPlaylistId !== "string" ||
    !PLAYLIST_ID_PATTERN.test(uploadsPlaylistId)
  ) {
    return errorResponse(
      502,
      "UPSTREAM_ERROR",
      "YouTube API mengirim respons yang tidak valid.",
    );
  }

  const thumbnails = snippet.thumbnails ?? {};
  const channel = {
    id,
    title: snippet.title ?? "",
    handle:
      typeof snippet.customUrl === "string" &&
      snippet.customUrl.startsWith("@")
        ? snippet.customUrl
        : null,
    thumbnail:
      thumbnails.high?.url ??
      thumbnails.medium?.url ??
      thumbnails.default?.url ??
      "",
    subscribers: statistics.hiddenSubscriberCount
      ? null
      : toCount(statistics.subscriberCount),
    videoCount: toCount(statistics.videoCount) ?? 0,
    uploadsPlaylistId,
  };

  return jsonResponse({ channel }, 200, CACHE_HEADERS);
}

function getChannelVideosParameters(searchParams) {
  const entries = [...searchParams.entries()];
  const allowedNames = ["playlistId", "pageToken"];
  if (
    entries.some(
      ([name]) => !allowedNames.includes(name),
    ) ||
    entries.filter(([name]) => name === "playlistId").length !== 1 ||
    entries.filter(([name]) => name === "pageToken").length > 1
  ) {
    return null;
  }

  const playlistId = searchParams.get("playlistId");
  const pageTokens = searchParams.getAll("pageToken");
  const pageToken = pageTokens.length === 0 ? null : pageTokens[0];

  if (
    !playlistId ||
    !PLAYLIST_ID_PATTERN.test(playlistId) ||
    (pageToken !== null && !PAGE_TOKEN_PATTERN.test(pageToken))
  ) {
    return null;
  }

  return { playlistId, pageToken };
}

async function getChannelVideos(request, env) {
  const parameters = getChannelVideosParameters(
    new URL(request.url).searchParams,
  );
  if (!parameters) {
    return errorResponse(
      400,
      "INVALID_PARAMS",
      "Parameter permintaan video channel tidak valid.",
    );
  }

  const playlistParameters = new URLSearchParams({
    part: "contentDetails",
    maxResults: "50",
    playlistId: parameters.playlistId,
  });
  if (parameters.pageToken !== null) {
    playlistParameters.set("pageToken", parameters.pageToken);
  }

  const playlistResult = await fetchYouTubeJson(
    "playlistItems",
    playlistParameters,
    env,
  );
  if (playlistResult.error) {
    return playlistResult.error;
  }

  const playlistData = playlistResult.data;
  if (
    !Array.isArray(playlistData.items) ||
    (playlistData.nextPageToken !== undefined &&
      typeof playlistData.nextPageToken !== "string")
  ) {
    return errorResponse(
      502,
      "UPSTREAM_ERROR",
      "YouTube API mengirim respons yang tidak valid.",
    );
  }

  const playlistEntries = playlistData.items;
  const videoIds = [
    ...new Set(
      playlistEntries
        .map((entry) => entry?.contentDetails?.videoId)
        .filter((id) => typeof id === "string" && VIDEO_ID_PATTERN.test(id)),
    ),
  ];

  let videos = [];
  if (videoIds.length > 0) {
    const videosResult = await fetchNormalizedVideos(videoIds, env);
    if (videosResult.error) {
      return videosResult.error;
    }
    videos = videosResult.items;
  }

  const videosById = new Map(videos.map((video) => [video.id, video]));
  const items = videoIds
    .map((id) => videosById.get(id))
    .filter((video) => video !== undefined);
  const returnedIds = new Set(items.map((video) => video.id));
  const skipped = playlistEntries.filter((entry) => {
    const id = entry?.contentDetails?.videoId;
    return typeof id !== "string" || !VIDEO_ID_PATTERN.test(id) || !returnedIds.has(id);
  }).length;

  return jsonResponse(
    {
      items,
      nextPageToken: playlistData.nextPageToken ?? null,
      skipped,
    },
    200,
    CACHE_HEADERS,
  );
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/videos") {
      if (request.method !== "GET") {
        return errorResponse(
          405,
          "METHOD_NOT_ALLOWED",
          "Method tidak diizinkan.",
          { Allow: "GET" },
        );
      }

      return getVideos(request, env);
    }

    if (pathname === "/api/channel") {
      if (request.method !== "GET") {
        return errorResponse(
          405,
          "METHOD_NOT_ALLOWED",
          "Method tidak diizinkan.",
          { Allow: "GET" },
        );
      }

      return getChannel(request, env);
    }

    if (pathname === "/api/channel-videos") {
      if (request.method !== "GET") {
        return errorResponse(
          405,
          "METHOD_NOT_ALLOWED",
          "Method tidak diizinkan.",
          { Allow: "GET" },
        );
      }

      return getChannelVideos(request, env);
    }

    if (pathname === "/api" || pathname.startsWith("/api/")) {
      return errorResponse(404, "NOT_FOUND", "Endpoint API tidak ditemukan.");
    }

    return env.ASSETS.fetch(request);
  },
};
