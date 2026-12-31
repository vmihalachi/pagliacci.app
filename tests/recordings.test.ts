import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { voicePartBeat, type VoiceClip } from "@laching/landing";
import { expect, test } from "vite-plus/test";
import { languages } from "../src/i18n/languages";

const dist = resolve(__dirname, "../dist");
const parts = [
  "general-long-shoes.1",
  "general-long-shoes.2",
  "general-pie-hug",
  "general-tear.1",
  "general-tear.2",
  "general-lion-chair.1",
  "general-lion-chair.2",
];

test.each(languages)(
  "$code has the four jokes, their recordings and mouth tracks",
  ({ code, path }) => {
    const page = readFileSync(join(dist, path, "index.html"), "utf8");
    const runtime = page.match(/id="runtime-i18n">([\s\S]*?)<\/script>/)?.[1];
    expect(runtime).toBeTruthy();
    const { jokes, mouthFPS, partBeat, listen, mute, noAudio } = JSON.parse(runtime!) as {
      jokes: { lines: string[]; clips: VoiceClip[] }[];
      mouthFPS: number;
      partBeat: number;
      listen: string;
      mute: string;
      noAudio: string;
    };
    expect(partBeat).toBe(voicePartBeat);
    for (const text of [listen, mute, noAudio]) expect(text.trim()).not.toBe("");
    expect(jokes.map(({ lines }) => lines.length)).toEqual([2, 1, 2, 2]);
    expect(jokes.map(({ clips }) => clips.length)).toEqual([2, 1, 2, 2]);
    const files = jokes
      .flatMap(({ clips }) => clips)
      .map(({ audio, mouth, duration }, index) => {
        const prefix = `/assets/voice/${code}-clown-${parts[index]}-`;
        expect(audio.startsWith(prefix)).toBe(true);
        expect(audio.slice(prefix.length)).toMatch(/^[a-f0-9]{8}\.m4a$/);
        expect(readFileSync(join(dist, audio)).subarray(4, 8).toString()).toBe("ftyp");
        expect(mouth).toMatch(/^[0-3]+$/);
        expect(Math.abs(mouth.length - duration * mouthFPS)).toBeLessThanOrEqual(1);
        return audio;
      });
    const published = readdirSync(join(dist, "assets/voice")).filter((name) =>
      name.startsWith(code + "-"),
    );
    expect(published.map((name) => "/assets/voice/" + name).sort()).toEqual(files.sort());
    expect(page).not.toMatch(/<(audio|video)\b|as="audio"/);
  },
);

test("only first-party media, with connections still disabled", () => {
  const headers = readFileSync(join(dist, "_headers"), "utf8");
  expect(headers).toContain("media-src 'self';");
  expect(headers).toContain("connect-src 'none';");
  expect(readdirSync(join(dist, "assets/voice"))).toHaveLength(parts.length * languages.length);
});
