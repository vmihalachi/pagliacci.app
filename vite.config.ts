import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  appleIcon,
  companionLanding,
  escapeAttr,
  escapeHtml,
  scriptJson,
  type CompanionLandingOptions,
  type Locale,
} from "@laching/landing";
import { defineConfig } from "vite-plus";
import {
  defaultLanguageCode,
  languages,
  type Language,
  type LanguageCode,
} from "./src/i18n/languages";

const root = __dirname;
const locales = Object.fromEntries(
  languages.map(({ code }) => [
    code,
    JSON.parse(readFileSync(resolve(root, `src/i18n/${code}.json`), "utf8")),
  ]),
) as Record<LanguageCode, any>;

/**
 * His jokes, per language. Drafts until milestone 3 writes the bank: then they come from the app's String
 * Catalog (`phrase.<id>`, `.1`/`.2`) by these ids, as on sunnysays, so the page quotes exactly what he says.
 * `yours` are the jokes a visitor tells him at the end of the page.
 */
type Joke = { id: string; lines: [string] | [string, string] };
const jokes = JSON.parse(readFileSync(resolve(root, "src/jokes.json"), "utf8")) as Record<
  LanguageCode,
  { his: Joke[]; yours: [string, string][] }
>;

/** Mister Pagliacci in a few lines (the menu bar glyph's style), inlined so CSS can switch his moods. */
const portrait = readFileSync(resolve(root, "src/portrait.svg"), "utf8").trim();

const siteUrl = "https://pagliacci.app";
/**
 * The store listings. Set the Mac one to `https://apps.apple.com/app/id<Apple ID>` and the Windows one to
 * `https://apps.microsoft.com/detail/<Store ID>` once each is approved; until then that button reads "coming soon".
 */
const appStoreUrl: string | null = null;
const microsoftStoreUrl: string | null = null;

/** The four panes, for a Microsoft Store button. */
const windowsIcon =
  '<svg class="store-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="currentColor"><rect x="1" y="1" width="10.5" height="10.5"/><rect x="12.5" y="1" width="10.5" height="10.5"/><rect x="1" y="12.5" width="10.5" height="10.5"/><rect x="12.5" y="12.5" width="10.5" height="10.5"/></g></svg>';

/** One store's button (`.store`, `data-store`), or "coming soon" while there's no listing. */
function storeLink(
  store: "mac" | "windows",
  url: string | null,
  icon: string,
  label: string,
  soon: string,
) {
  if (!url) {
    return `<span class="store store-soon" data-store="${store}">${icon}<span>${escapeHtml(soon)}</span></span>`;
  }
  return `<a class="store" data-store="${store}" href="${escapeAttr(url)}">${icon}<span>${escapeHtml(label)}</span></a>`;
}

/** Both store buttons (`.store-buttons`); main.js puts the visitor's own platform first. */
function renderStoreButton(locale: Locale) {
  const { store } = locale;
  return `<div class="store-buttons">${storeLink("mac", appStoreUrl, appleIcon, store.mac, store.soon)}${storeLink(
    "windows",
    microsoftStoreUrl,
    windowsIcon,
    store.windows,
    store.soonWindows,
  )}</div>`;
}

/** A joke's lines as the hero prints them before the script takes over (and for readers without it). */
function renderJoke(joke: Joke) {
  const [first, second] = joke.lines;
  const setup = second ? first : "";
  const punch = second ?? first;
  return `<p class="setup"${setup ? "" : " hidden"}>${escapeHtml(setup)}</p><p class="punch">${escapeHtml(punch)}</p>`;
}

/** The social card's punchline in two lines (SVG text doesn't wrap): split at the space nearest the middle. */
function twoLines(text: string) {
  const spaces = [...text.matchAll(/ /g)].map((match) => match.index!);
  if (!spaces.length) return { punch1: text, punch2: "" };
  const middle = spaces.reduce((best, index) =>
    Math.abs(index - text.length / 2) < Math.abs(best - text.length / 2) ? index : best,
  );
  return { punch1: text.slice(0, middle), punch2: text.slice(middle + 1) };
}

// The footer's sibling apps and Laching. The same three apps go in every landing, each at its siteUrl (the plugin
// leaves out this site's own) and its own name; the labels are this page's, from `footer` in the locale files.
const moreFrom: NonNullable<CompanionLandingOptions<Language>["moreFrom"]> = {
  apps: [
    {
      name: "mybackhurts",
      url: "https://mybackhurts.app",
      tagline: (locale) => locale.footer.taglines.mybackhurts,
    },
    { name: "Mister Pagliacci", url: "https://pagliacci.app" },
    {
      name: "sunnysays",
      url: "https://sunnysays.app",
      tagline: (locale) => locale.footer.taglines.sunnysays,
    },
  ],
  label: (locale) => locale.footer.moreFrom,
  builtOn: {
    url: "https://vmihalachi.github.io/laching/",
    label: (locale) => locale.footer.builtOn,
  },
};

/**
 * The page's plumbing (every language's home page from `index.html`, the legal pages' links, the sitemap, the
 * `_headers` with its CSP, the social cards and icons) is Laching's (`@laching/landing`); what's here is his:
 * the languages and URLs, the jokes and the portrait, the store link and the card's joke.
 */
const landing = companionLanding({
  root,
  siteUrl,
  appStoreUrl,
  // What `laching-landing check` holds every legal page to, in every language: both stores (each the store
  // button's listing URL, null while it isn't live) and both platforms, as the pages write them.
  stores: { apple: appStoreUrl, microsoft: microsoftStoreUrl },
  platforms: ["Mac", "Windows"],
  contactEmail: "hello@pagliacci.app",
  languages,
  defaultLanguageCode,
  locales,
  placeholders: (key, language: Language, locale) => {
    switch (key) {
      case "portrait":
        return portrait;
      case "firstJoke":
        return renderJoke(jokes[language.code].his[0]);
      // The 404's words in every language, with its footer's, for not-found.js to pick the visitor's.
      case "notFoundJson":
        return scriptJson(
          Object.fromEntries(
            languages.map((other) => {
              const words = locales[other.code];
              return [
                other.code,
                {
                  ...words.notFound,
                  moreFrom: moreFrom.label(words, other),
                  builtOn: moreFrom.builtOn?.label(words, other) ?? "",
                  // Each app's tagline by its link, as the footer lists them.
                  taglines: Object.fromEntries(
                    moreFrom.apps.flatMap(({ url, tagline }) =>
                      tagline ? [[url, tagline(words, other)]] : [],
                    ),
                  ),
                },
              ];
            }),
          ),
        );
      case "runtimeJson":
        return scriptJson({
          ...locale.runtime,
          jokes: jokes[language.code].his.map(({ lines }) => lines),
          yours: jokes[language.code].yours,
          tell: locale.finale.tell,
          again: locale.finale.again,
          shh: locale.hero.shh,
          wake: locale.hero.wake,
        });
      default:
        return undefined;
    }
  },
  jsonLd: (language, locale) => ({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Mister Pagliacci",
    description: locale.meta.description,
    applicationCategory: "EntertainmentApplication",
    operatingSystem: "macOS, Windows",
    inLanguage: language.code,
    url: `${siteUrl}${language.path}`,
    image: `${siteUrl}/og-${language.code}.png`,
    ...(appStoreUrl || microsoftStoreUrl ? { installUrl: appStoreUrl ?? microsoftStoreUrl } : {}),
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    author: { "@type": "Person", name: "Vlad Mihalachi", url: "https://vmihalachi.com" },
  }),
  languageSwitcher: "inline",
  storeButton: renderStoreButton,
  moreFrom,
  localeProblems: ({ code }) =>
    jokes[code as LanguageCode]?.his.length ? undefined : `No jokes for ${code} in src/jokes.json`,
  og: {
    dir: resolve(root, "og"),
    iconPath: resolve(root, "public/favicon.svg"),
    fontFamily: "Bodoni Moda",
    iconBackground: "#B8321D",
    // The card prints his first joke, from the same list the page plays.
    copy: (language, locale) => {
      const [first, second] = jokes[language.code].his[0].lines;
      return { ...locale.og, setup: second ? first : "", ...twoLines(second ?? first) };
    },
  },
});

export default defineConfig({
  ...landing,
  // The site check is a byte-for-byte copy of agent-setup's site-check.mjs, so the formatter leaves it as it is.
  fmt: { ignorePatterns: ["scripts/site-check.mjs"] },
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
});
