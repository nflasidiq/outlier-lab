import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  fetchChannel,
  fetchChannelVideos,
  fetchVideos,
  getApiErrorMessage,
} from "../api.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchVideos", () => {
  it("returns empty results without making a request for no IDs", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchVideos([])).resolves.toEqual({
      items: [],
      missingIds: [],
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("requests IDs in chunks of 50 and combines the responses", async () => {
    const ids = Array.from(
      { length: 51 },
      (_, index) => `id${String(index).padStart(8, "0")}`,
    );
    const fetchMock = vi.fn(async (url) => {
      const requestedIds = new URL(url, "http://localhost").searchParams
        .get("ids")
        .split(",");

      return new Response(
        JSON.stringify({
          items: requestedIds.map((id) => ({ id })),
          missingIds: [],
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchVideos(ids);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.items.map((item) => item.id)).toEqual(ids);
    expect(result.missingIds).toEqual([]);
  });

  it("passes the server error code through as an ApiError", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              error: { code: "QUOTA_EXCEEDED", message: "private detail" },
            }),
            { status: 503 },
          ),
      ),
    );

    await expect(fetchVideos(["dQw4w9WgXcQ"])).rejects.toMatchObject({
      name: "ApiError",
      code: "QUOTA_EXCEEDED",
      message: "Kuota harian habis. Coba lagi besok.",
    });
  });

  it("uses NETWORK_ERROR when fetch cannot reach the server", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network detail");
      }),
    );

    await expect(fetchVideos(["dQw4w9WgXcQ"])).rejects.toMatchObject({
      code: "NETWORK_ERROR",
      message: "Koneksi bermasalah. Cek internet-mu.",
    });
  });

  it("fails the whole batch when any chunk fails", async () => {
    let requestCount = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        requestCount += 1;
        if (requestCount === 1) {
          return new Response(JSON.stringify({ items: [], missingIds: [] }), {
            status: 200,
          });
        }

        return new Response(
          JSON.stringify({ error: { code: "UPSTREAM_ERROR" } }),
          { status: 502 },
        );
      }),
    );

    const ids = Array.from({ length: 51 }, (_, index) => String(index));
    await expect(fetchVideos(ids)).rejects.toMatchObject({
      code: "UPSTREAM_ERROR",
    });
  });

  it("rejects malformed success responses safely", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ items: [] }), { status: 200 }),
      ),
    );

    await expect(fetchVideos(["dQw4w9WgXcQ"])).rejects.toMatchObject({
      code: "UPSTREAM_ERROR",
    });
  });
});

describe("fetchChannel", () => {
  it("sends the parsed selector and forwards the abort signal", async () => {
    const controller = new AbortController();
    const channel = {
      id: "UCabcdefghijklmnopqrstuv",
      title: "Test channel",
    };
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ channel }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchChannel({ type: "handle", value: "@NoSignal" }, controller.signal),
    ).resolves.toEqual(channel);

    const [url, options] = fetchMock.mock.calls[0];
    expect(new URL(url, "http://localhost").searchParams.get("handle")).toBe(
      "@NoSignal",
    );
    expect(options.signal).toBe(controller.signal);
  });

  it("preserves AbortError rather than turning cancellation into a network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new DOMException("Aborted", "AbortError");
      }),
    );

    await expect(
      fetchChannel({ type: "id", value: "UCabcdefghijklmnopqrstuv" }),
    ).rejects.toMatchObject({ name: "AbortError" });
  });
});

describe("fetchChannelVideos", () => {
  it("sends the page token and validates the page response", async () => {
    const controller = new AbortController();
    const page = {
      items: [{ id: "dQw4w9WgXcQ", views: 10 }],
      nextPageToken: "page_2",
      skipped: 1,
    };
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify(page), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchChannelVideos(
        { playlistId: "UUabcdefghijklmnopqrstuv", pageToken: "page_1" },
        controller.signal,
      ),
    ).resolves.toEqual(page);

    const [url, options] = fetchMock.mock.calls[0];
    const params = new URL(url, "http://localhost").searchParams;
    expect(params.get("playlistId")).toBe("UUabcdefghijklmnopqrstuv");
    expect(params.get("pageToken")).toBe("page_1");
    expect(options.signal).toBe(controller.signal);
  });

  it("omits an absent page token", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ items: [], nextPageToken: null, skipped: 0 }),
          { status: 200 },
        ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await fetchChannelVideos({ playlistId: "UUabcdefghijklmnopqrstuv" });

    const params = new URL(fetchMock.mock.calls[0][0], "http://localhost")
      .searchParams;
    expect(params.has("pageToken")).toBe(false);
  });

  it("maps channel endpoint errors to ApiError with a friendly message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              error: { code: "CHANNEL_NOT_FOUND", message: "private detail" },
            }),
            { status: 404 },
          ),
      ),
    );

    await expect(
      fetchChannel({ type: "handle", value: "@missing" }),
    ).rejects.toMatchObject({
      code: "CHANNEL_NOT_FOUND",
      message: "Channel tidak ditemukan. Periksa link atau handle-nya.",
    });
  });
});

describe("getApiErrorMessage", () => {
  it.each([
    ["INVALID_IDS", "Ada link yang tidak bisa dibaca. Coba cek lagi."],
    ["SERVER_MISCONFIGURED", "Server belum siap. Coba lagi nanti."],
    ["QUOTA_EXCEEDED", "Kuota harian habis. Coba lagi besok."],
    ["UPSTREAM_ERROR", "Server lagi sibuk. Coba lagi sebentar lagi."],
    ["NETWORK_ERROR", "Koneksi bermasalah. Cek internet-mu."],
    [
      "INVALID_PARAMS",
      "Format permintaan channel tidak valid. Periksa link channel lalu coba lagi.",
    ],
    [
      "CHANNEL_NOT_FOUND",
      "Channel tidak ditemukan. Periksa link atau handle-nya.",
    ],
    [
      "UNSUPPORTED_CHANNEL_URL",
      "Link /c/ belum bisa dipakai. Buka channel di YouTube, lalu salin link yang berawalan @ dari address bar.",
    ],
    ["IS_VIDEO_LINK", "Ini link video, pakai tab Long atau Shorts."],
  ])("maps %s to a friendly message", (code, message) => {
    expect(getApiErrorMessage(code)).toBe(message);
  });

  it.each(["UNKNOWN_CODE", "constructor"])(
    "uses a safe generic message for unknown error code %s",
    (code) => {
      expect(getApiErrorMessage(code)).toBe(
        "Server lagi sibuk. Coba lagi sebentar lagi.",
      );
    },
  );

  it("exports a typed error carrying the code", () => {
    expect(new ApiError("INVALID_IDS")).toMatchObject({
      name: "ApiError",
      code: "INVALID_IDS",
    });
  });
});
