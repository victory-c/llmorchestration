import { describe, expect, it } from "vitest";
import { ELEVENLABS_INTERNALS } from "@/server/tts/elevenLabsTTS";

describe("elevenLabsTTS estimateDurationMs", () => {
  it("uses the bitrate requested in the synthesize URL (128 kbps)", () => {
    // 128 kbps = 16,000 bytes/sec → 1 second of audio = 16,000 bytes.
    const oneSecond = new Uint8Array(ELEVENLABS_INTERNALS.MP3_BYTES_PER_SECOND);
    const ms = ELEVENLABS_INTERNALS.estimateDurationMs(oneSecond, "hello");
    expect(ms).toBeGreaterThanOrEqual(950);
    expect(ms).toBeLessThanOrEqual(1050);
  });

  it("declares 16,000 bytes/sec to match mp3_44100_128", () => {
    expect(ELEVENLABS_INTERNALS.MP3_BYTES_PER_SECOND).toBe(16_000);
  });

  it("falls back to text length when byte duration would be zero", () => {
    const empty = new Uint8Array(0);
    const ms = ELEVENLABS_INTERNALS.estimateDurationMs(empty, "abcdefg");
    expect(ms).toBeGreaterThanOrEqual(500);
  });
});
