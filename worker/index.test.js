import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "./index.js";

const CHANNEL_ID = "UC_x5XG1OV2P6uZZ5FSM9Ttw";
const UPLOADS_PLAYLIST_ID = "UU_x5XG1OV2P6uZZ5FSM9Ttw";

afterEach(() => {
  vi.unstubAllGlobals();
});

function makeRequest(path, method = "GET") {
  return new Request(`https://outlier-lab.test${path}`, { method });
}

function makeEnv(apiKey = "test-api-key") {
  return {
    YOUTUBE_API_KEY: apiKey,
    ASSETS: { fetch: vi.fn() },
  };
}

function makeChannelItem(overrides = {}) {
  return {
    id: CHANNEL_ID,
    snippet: {
      title: "Test channel",
      customUrl: "@testchannel",
      thumbnails: { high: { url: "https://img.test/channel.jpg" } },
    },
    statistics: {
      subscriberCount: "1234",
      videoCount: "250",
    },
    contentDetails: {
      relatedPlaylists: { uploads: UPLOADS_PLAYLIST_ID },
    },
    ...overrides,
  };
}

describe("Worker routes", () => {
  it("normalizes YouTube videos and lists missing IDs", async () => {
    const upstreamFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            items: [
              {
                id: "dQw4w9WgXcQ",
                snippet: {
                  title: "Video title",
                  thumbnails: { medium: { url: "https://img.test/video.jpg" } },
                  publishedAt: "2025-01-31T10:00:00Z",
                },
                statistics: { viewCount: "123", likeCount: "12" },
                contentDetails: { duration: "PT45S" },
              },
            ],
          }),
          { status: 200 },
        ),
    );
    vi.stubGlobal("fetch", upstreamFetch);

    const response = await worker.fetch(
      makeRequest("/api/videos?ids=dQw4w9WgXcQ,dQw4w9WgXcQ,M7lc1UVf-VE"),
      makeEnv(),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBeNull();
    await expect(response.json()).resolves.toEqual({
      items: [
        {
          id: "dQw4w9WgXcQ",
          title: "Video title",
          thumbnail: "https://img.test/video.jpg",
          publishedAt: "2025-01-31T10:00:00Z",
          views: 123,
          likes: 12,
          comments: null,
          duration: "PT45S",
        },
      ],
      missingIds: ["M7lc1UVf-VE"],
    });

    const youtubeUrl = new URL(upstreamFetch.mock.calls[0][0]);
    expect(youtubeUrl.searchParams.get("id")).toBe("dQw4w9WgXcQ,M7lc1UVf-VE");
    expect(youtubeUrl.searchParams.get("key")).toBe("test-api-key");
  });

  it("rejects malformed or oversized ID lists without calling YouTube", async () => {
    const upstreamFetch = vi.fn();
    vi.stubGlobal("fetch", upstreamFetch);
    const env = makeEnv();

    const malformed = await worker.fetch(
      makeRequest("/api/videos?ids=abc"),
      env,
    );
    const oversizedIds = Array.from({ length: 51 }, () => "dQw4w9WgXcQ");
    const oversized = await worker.fetch(
      makeRequest(`/api/videos?ids=${oversizedIds.join(",")}`),
      env,
    );

    expect(malformed.status).toBe(400);
    await expect(malformed.json()).resolves.toEqual({
      error: {
        code: "INVALID_IDS",
        message: "Format ID video tidak valid.",
      },
    });
    expect(oversized.status).toBe(400);
    expect(upstreamFetch).not.toHaveBeenCalled();
  });

  it("returns a server configuration error when the API key is missing", async () => {
    const upstreamFetch = vi.fn();
    vi.stubGlobal("fetch", upstreamFetch);

    const response = await worker.fetch(
      makeRequest("/api/videos?ids=dQw4w9WgXcQ"),
      makeEnv(" "),
    );

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "SERVER_MISCONFIGURED" },
    });
    expect(upstreamFetch).not.toHaveBeenCalled();
  });

  it("maps YouTube quota errors without exposing upstream details", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              error: {
                errors: [{ reason: "quotaExceeded" }],
                message: "secret upstream message",
              },
            }),
            { status: 403 },
          ),
      ),
    );

    const response = await worker.fetch(
      makeRequest("/api/videos?ids=dQw4w9WgXcQ"),
      makeEnv(),
    );

    expect(response.status).toBe(503);
    const body = await response.text();
    expect(body).toContain('"code":"QUOTA_EXCEEDED"');
    expect(body).not.toContain("secret upstream message");
    expect(body).not.toContain("test-api-key");
  });

  it("maps other upstream HTTP errors to a generic 502 response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              error: { message: "private upstream detail" },
            }),
            { status: 500 },
          ),
      ),
    );

    const response = await worker.fetch(
      makeRequest("/api/videos?ids=dQw4w9WgXcQ"),
      makeEnv(),
    );

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "UPSTREAM_ERROR",
        message: "YouTube API tidak dapat memproses permintaan.",
      },
    });
  });

  it("maps network failures to a generic 502 response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("private network detail");
      }),
    );

    const response = await worker.fetch(
      makeRequest("/api/videos?ids=dQw4w9WgXcQ"),
      makeEnv(),
    );

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "UPSTREAM_ERROR" },
    });
  });

  it("returns 405 for non-GET requests to the video endpoint", async () => {
    const upstreamFetch = vi.fn();
    vi.stubGlobal("fetch", upstreamFetch);

    const response = await worker.fetch(
      makeRequest("/api/videos", "POST"),
      makeEnv(),
    );

    expect(response.status).toBe(405);
    expect(response.headers.get("Allow")).toBe("GET");
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "METHOD_NOT_ALLOWED" },
    });
    expect(upstreamFetch).not.toHaveBeenCalled();
  });

  it("returns a JSON 404 for other API paths", async () => {
    const assetsFetch = vi.fn();
    const response = await worker.fetch(makeRequest("/api/other"), {
      ...makeEnv(),
      ASSETS: { fetch: assetsFetch },
    });

    expect(response.status).toBe(404);
    expect(response.headers.get("Content-Type")).toContain("application/json");
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "NOT_FOUND" },
    });
    expect(assetsFetch).not.toHaveBeenCalled();
  });

  it("looks up a channel by handle and caches the successful response", async () => {
    const upstreamFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ items: [makeChannelItem()] }),
          { status: 200 },
        ),
    );
    vi.stubGlobal("fetch", upstreamFetch);

    const response = await worker.fetch(
      makeRequest("/api/channel?handle=%40testchannel"),
      makeEnv(),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=300");
    await expect(response.json()).resolves.toEqual({
      channel: {
        id: CHANNEL_ID,
        title: "Test channel",
        handle: "@testchannel",
        thumbnail: "https://img.test/channel.jpg",
        subscribers: 1234,
        videoCount: 250,
        uploadsPlaylistId: UPLOADS_PLAYLIST_ID,
      },
    });

    const youtubeUrl = new URL(upstreamFetch.mock.calls[0][0]);
    expect(youtubeUrl.pathname).toBe("/youtube/v3/channels");
    expect(youtubeUrl.searchParams.get("forHandle")).toBe("@testchannel");
    expect(youtubeUrl.searchParams.get("part")).toBe(
      "snippet,statistics,contentDetails",
    );
    expect(youtubeUrl.searchParams.get("key")).toBe("test-api-key");
  });

  it("looks up a channel by ID and permits an omitted @ on handles", async () => {
    const upstreamFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ items: [makeChannelItem()] }),
          { status: 200 },
        ),
    );
    vi.stubGlobal("fetch", upstreamFetch);

    const idResponse = await worker.fetch(
      makeRequest(`/api/channel?id=${CHANNEL_ID}`),
      makeEnv(),
    );
    const handleResponse = await worker.fetch(
      makeRequest("/api/channel?handle=testchannel"),
      makeEnv(),
    );

    expect(idResponse.status).toBe(200);
    expect(handleResponse.status).toBe(200);
    expect(
      new URL(upstreamFetch.mock.calls[0][0]).searchParams.get("id"),
    ).toBe(CHANNEL_ID);
    expect(
      new URL(upstreamFetch.mock.calls[1][0]).searchParams.get("forHandle"),
    ).toBe("@testchannel");
    expect(upstreamFetch).toHaveBeenCalledTimes(2);
  });

  it("accepts Unicode handles and maps legacy usernames to forUsername", async () => {
    const upstreamFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ items: [makeChannelItem()] }),
          { status: 200 },
        ),
    );
    vi.stubGlobal("fetch", upstreamFetch);

    const unicodeHandleResponse = await worker.fetch(
      makeRequest("/api/channel?handle=%C3%A9xample"),
      makeEnv(),
    );
    const usernameResponse = await worker.fetch(
      makeRequest("/api/channel?username=Google_Developers-1"),
      makeEnv(),
    );

    expect(unicodeHandleResponse.status).toBe(200);
    expect(usernameResponse.status).toBe(200);
    expect(
      new URL(upstreamFetch.mock.calls[0][0]).searchParams.get("forHandle"),
    ).toBe("@éxample");
    expect(
      new URL(upstreamFetch.mock.calls[1][0]).searchParams.get("forUsername"),
    ).toBe("Google_Developers-1");
  });

  it("rejects invalid channel selectors before calling YouTube", async () => {
    const upstreamFetch = vi.fn();
    vi.stubGlobal("fetch", upstreamFetch);

    const invalidUrls = [
      "/api/channel?handle=ab!",
      "/api/channel?id=UCshort",
      "/api/channel?username=bad%2Fname",
      "/api/channel?handle=one&id=UC_x5XG1OV2P6uZZ5FSM9Ttw",
      "/api/channel?handle=validhandle&unexpected=value",
      "/api/channel?handle=first&handle=second",
    ];

    for (const path of invalidUrls) {
      const response = await worker.fetch(makeRequest(path), makeEnv());
      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        error: { code: "INVALID_PARAMS" },
      });
    }

    expect(upstreamFetch).not.toHaveBeenCalled();
  });

  it("returns CHANNEL_NOT_FOUND for a valid handle with no result", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ items: [] }), { status: 200 }),
      ),
    );

    const response = await worker.fetch(
      makeRequest("/api/channel?handle=no-such-channel-987"),
      makeEnv(),
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "CHANNEL_NOT_FOUND" },
    });
  });

  it("fetches a playlist page, normalizes videos, keeps playlist order, and counts skipped entries", async () => {
    const upstreamFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              { contentDetails: { videoId: "dQw4w9WgXcQ" } },
              { contentDetails: { videoId: "M7lc1UVf-VE" } },
              { contentDetails: {} },
              { contentDetails: { videoId: "abcDEF123_-" } },
            ],
            nextPageToken: "page_2-token",
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                id: "abcDEF123_-",
                snippet: { title: "Third video" },
                statistics: { viewCount: "30" },
                contentDetails: { duration: "PT30S" },
              },
              {
                id: "dQw4w9WgXcQ",
                snippet: { title: "First video" },
                statistics: { viewCount: "10" },
                contentDetails: { duration: "PT10S" },
              },
            ],
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal("fetch", upstreamFetch);

    const response = await worker.fetch(
      makeRequest(
        `/api/channel-videos?playlistId=${UPLOADS_PLAYLIST_ID}&pageToken=page_1`,
      ),
      makeEnv(),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=300");
    await expect(response.json()).resolves.toEqual({
      items: [
        {
          id: "dQw4w9WgXcQ",
          title: "First video",
          thumbnail: "",
          publishedAt: "",
          views: 10,
          likes: null,
          comments: null,
          duration: "PT10S",
        },
        {
          id: "abcDEF123_-",
          title: "Third video",
          thumbnail: "",
          publishedAt: "",
          views: 30,
          likes: null,
          comments: null,
          duration: "PT30S",
        },
      ],
      nextPageToken: "page_2-token",
      skipped: 2,
    });

    const playlistUrl = new URL(upstreamFetch.mock.calls[0][0]);
    const videosUrl = new URL(upstreamFetch.mock.calls[1][0]);
    expect(playlistUrl.pathname).toBe("/youtube/v3/playlistItems");
    expect(playlistUrl.searchParams.get("pageToken")).toBe("page_1");
    expect(playlistUrl.searchParams.get("maxResults")).toBe("50");
    expect(videosUrl.pathname).toBe("/youtube/v3/videos");
    expect(videosUrl.searchParams.get("id")).toBe(
      "dQw4w9WgXcQ,M7lc1UVf-VE,abcDEF123_-",
    );
    expect(upstreamFetch).toHaveBeenCalledTimes(2);
  });

  it("skips videos.list when a playlist page has no valid video IDs", async () => {
    const upstreamFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            items: [{ contentDetails: {} }, {}],
          }),
          { status: 200 },
        ),
    );
    vi.stubGlobal("fetch", upstreamFetch);

    const response = await worker.fetch(
      makeRequest(`/api/channel-videos?playlistId=${UPLOADS_PLAYLIST_ID}`),
      makeEnv(),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      items: [],
      nextPageToken: null,
      skipped: 2,
    });
    expect(upstreamFetch).toHaveBeenCalledOnce();
  });

  it("rejects malformed playlist IDs and page tokens before calling YouTube", async () => {
    const upstreamFetch = vi.fn();
    vi.stubGlobal("fetch", upstreamFetch);

    const invalidUrls = [
      "/api/channel-videos?playlistId=bad%21",
      `/api/channel-videos?playlistId=${UPLOADS_PLAYLIST_ID}&pageToken=`,
      `/api/channel-videos?playlistId=${UPLOADS_PLAYLIST_ID}&pageToken=bad%2Ftoken`,
      `/api/channel-videos?playlistId=${UPLOADS_PLAYLIST_ID}&pageToken=${"a".repeat(201)}`,
      `/api/channel-videos?playlistId=${UPLOADS_PLAYLIST_ID}&pageToken=one&pageToken=two`,
    ];

    for (const path of invalidUrls) {
      const response = await worker.fetch(makeRequest(path), makeEnv());
      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        error: { code: "INVALID_PARAMS" },
      });
    }

    expect(upstreamFetch).not.toHaveBeenCalled();
  });

  it("uses the shared quota error mapping for channel endpoints", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              error: {
                errors: [{ reason: "quotaExceeded" }],
                message: "private upstream detail",
              },
            }),
            { status: 403 },
          ),
      ),
    );

    const response = await worker.fetch(
      makeRequest("/api/channel?handle=testchannel"),
      makeEnv(),
    );

    expect(response.status).toBe(503);
    const body = await response.text();
    expect(body).toContain('"code":"QUOTA_EXCEEDED"');
    expect(body).not.toContain("private upstream detail");
    expect(body).not.toContain("test-api-key");
  });

  it("returns 405 for non-GET channel endpoint requests", async () => {
    const upstreamFetch = vi.fn();
    vi.stubGlobal("fetch", upstreamFetch);

    const response = await worker.fetch(
      makeRequest("/api/channel?handle=testchannel", "POST"),
      makeEnv(),
    );

    expect(response.status).toBe(405);
    expect(response.headers.get("Allow")).toBe("GET");
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "METHOD_NOT_ALLOWED" },
    });
    expect(upstreamFetch).not.toHaveBeenCalled();
  });

  it("forwards non-API paths to static assets", async () => {
    const assetsResponse = new Response("app shell");
    const assetsFetch = vi.fn(async () => assetsResponse);

    const response = await worker.fetch(makeRequest("/"), {
      ...makeEnv(),
      ASSETS: { fetch: assetsFetch },
    });

    expect(response).toBe(assetsResponse);
    expect(assetsFetch).toHaveBeenCalledOnce();
  });
});
