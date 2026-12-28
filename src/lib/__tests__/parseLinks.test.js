import { describe, expect, it } from "vitest";
import { parseLinks } from "../parseLinks.js";

const VIDEO_ID = "dQw4w9WgXcQ";

describe("parseLinks", () => {
  it.each([
    [`https://www.youtube.com/watch?v=${VIDEO_ID}&t=120s`, false],
    [`https://youtu.be/${VIDEO_ID}?si=abc`, false],
    [`https://m.youtube.com/watch?v=${VIDEO_ID}`, false],
    [`https://music.youtube.com/watch?v=${VIDEO_ID}`, false],
    [`https://www.youtube.com/shorts/${VIDEO_ID}`, true],
    [`https://www.youtube.com/live/${VIDEO_ID}`, false],
    [`https://www.youtube.com/embed/${VIDEO_ID}`, false],
    [`youtube.com/watch?v=${VIDEO_ID}`, false],
  ])("extracts the video ID from %s", (input, isShortsUrl) => {
    expect(parseLinks(input)).toEqual({
      valid: [{ id: VIDEO_ID, url: input, isShortsUrl }],
      invalid: [],
      duplicatesRemoved: 0,
    });
  });

  it("ignores blank lines, trims input, and keeps only the first duplicate", () => {
    const firstLink = `https://youtu.be/${VIDEO_ID}`;
    const result = parseLinks(`  ${firstLink}  \r\n\r\n${firstLink}`);

    expect(result.valid).toEqual([
      { id: VIDEO_ID, url: firstLink, isShortsUrl: false },
    ]);
    expect(result.invalid).toEqual([]);
    expect(result.duplicatesRemoved).toBe(1);
  });

  it.each([
    "halo",
    "https://google.com",
    "https://youtu.be/abc",
    "https://www.youtube.com/channel/UC123",
  ])("reports an invalid link: %s", (input) => {
    const result = parseLinks(input);

    expect(result.valid).toEqual([]);
    expect(result.invalid).toHaveLength(1);
    expect(result.invalid[0].line).toBe(input);
    expect(result.invalid[0].reason).toEqual(expect.any(String));
    expect(result.duplicatesRemoved).toBe(0);
  });

  it("requires rawText to be a string", () => {
    expect(() => parseLinks(null)).toThrow(TypeError);
  });
});
