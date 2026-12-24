import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "./index.js";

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
