import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createVoices, snapshotVoices } from "@laching/landing";
import { languages, type LanguageCode } from "./src/i18n/languages";

const ids = ["general-long-shoes", "general-pie-hug", "general-tear", "general-lion-chair"];
type Lines = Record<LanguageCode, Record<string, string>>;

/** Inside the app, refresh the same four jokes in both languages. On its own the site builds from the committed cut. */
export function recordedJokes(root: string) {
  const catalog = resolve(root, "../macos/Pagliacci/Resources/Localizable.xcstrings");
  const source = resolve(root, "../voices/Voice");
  const out = join(root, "app-data/voice");
  const linesPath = join(root, "app-data/lines.json");
  const refresh = existsSync(catalog) && existsSync(join(source, "manifest.json"));
  if (refresh) snapshotVoices({ source, out, clipIds: ids });

  const voice = createVoices(out);
  const manifest = JSON.parse(readFileSync(join(out, "manifest.json"), "utf8"));
  const strings = refresh ? JSON.parse(readFileSync(catalog, "utf8")).strings : undefined;
  const lines: Lines = refresh ? { en: {}, it: {} } : JSON.parse(readFileSync(linesPath, "utf8"));

  // snapshotVoices keeps all voices and languages. Adding one to the app shouldn't publish it here by accident.
  if (Object.keys(manifest.languages).length !== languages.length) {
    throw new Error("Check the languages in the voice snapshot before publishing it.");
  }

  function forLanguage(code: LanguageCode) {
    if (voice.voices(code).join() !== "clown") throw new Error(`Unexpected voices for ${code}`);
    const recorded = manifest.languages[code].voices.clown.clips;
    return ids.map((id) => {
      const clips = voice.parts(code, id)?.clown;
      if (!clips || clips.length < 1 || clips.length > 2)
        throw new Error(`Check the parts of ${code}/${id}`);
      const text = clips.map((_, index) => {
        const part = clips.length === 1 ? id : `${id}.${index + 1}`;
        if (refresh)
          lines[code][part] = strings[`phrase.${part}`]?.localizations[code]?.stringUnit?.value;
        const line = lines[code][part];
        if (!line || createHash("sha256").update(line).digest("hex") !== recorded[part].textHash) {
          throw new Error(`Missing or stale text for ${code}/${part}`);
        }
        return line;
      });
      return { lines: text, clips };
    });
  }

  const jokes = Object.fromEntries(
    languages.map(({ code }) => [code, forLanguage(code)]),
  ) as Record<LanguageCode, ReturnType<typeof forLanguage>>;
  if (refresh) {
    const data = JSON.stringify(lines, null, 2) + "\n";
    if (!existsSync(linesPath) || readFileSync(linesPath, "utf8") !== data)
      writeFileSync(linesPath, data);
  }
  return { jokes, voice };
}
