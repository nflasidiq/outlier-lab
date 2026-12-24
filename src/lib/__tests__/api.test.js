import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, fetchVideos, getApiErrorMessage } from "../api.js";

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

describe("getApiErrorMessage", () => {
  it.each([
    ["INVALID_IDS", "Ada link yang tidak bisa dibaca. Coba cek lagi."],
    ["SERVER_MISCONFIGURED", "Server belum siap. Coba lagi nanti."],
    ["QUOTA_EXCEEDED", "Kuota harian habis. Coba lagi besok."],
    ["UPSTREAM_ERROR", "Server lagi sibuk. Coba lagi sebentar lagi."],
    ["NETWORK_ERROR", "Koneksi bermasalah. Cek internet-mu."],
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
