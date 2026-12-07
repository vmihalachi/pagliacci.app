import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, test } from "vite-plus/test";

// Reads the built pages, so it runs after `vp build` (see the `check` script).
const dist = resolve(__dirname, "../dist");

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return pages(path);
    return name.endsWith(".html") ? [path] : [];
  });
}

/** Every navigation landmark's accessible name on a page (`<nav>` or `role="navigation"`, by `aria-label`). */
function navigationNames(html: string) {
  const tags = html.match(/<nav\b[^>]*>|<[a-z]+\b[^>]*\brole="navigation"[^>]*>/g) ?? [];
  return tags.map((tag) => tag.match(/\baria-label="([^"]*)"/)?.[1] ?? "");
}

describe("navigation landmarks", () => {
  const built = pages(dist);

  test("dist has been built", () => {
    expect(built.length).toBeGreaterThan(0);
  });

  // Screen readers list landmarks by role and name: two navigations with the same name can't be told apart.
  test.each(built.map((path) => [relative(dist, path), path]))(
    "%s names each navigation differently",
    (_, path) => {
      const names = navigationNames(readFileSync(path, "utf8"));
      const repeated = names.filter((name, index) => names.indexOf(name) !== index);
      expect(repeated, `navigations: ${JSON.stringify(names)}`).toEqual([]);
    },
  );
});
