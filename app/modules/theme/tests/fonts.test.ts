import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { generateFontFace, getMetricsForFamily, readMetrics } from "fontaine";
import { describe, expect, it } from "vitest";

// DESIGN.md §3's typefaces: self-hosted in app/fonts/, named by theme.css,
// each with an Arial fallback sized to match it.
const appDir = join(import.meta.dirname, "../../..");
const fontsDir = join(appDir, "fonts");
const fontsCss = readFileSync(join(fontsDir, "fonts.css"), "utf8");
const themeCss = readFileSync(join(appDir, "modules/theme/theme.css"), "utf8");
const appCss = readFileSync(join(appDir, "app.css"), "utf8");

/** The declarations of each `@font-face` in fonts.css for `family`. */
function fontFaces(family: string): Record<string, string>[] {
  return [...fontsCss.matchAll(/@font-face\s*{([^}]*)}/g)]
    .map(([, body = ""]) =>
      Object.fromEntries(
        body
          .split(";")
          .map((declaration) => declaration.split(":").map((part) => part.trim()))
          .filter(([property]) => property)
          .map(([property = "", ...value]) => [property, value.join(":").replace(/\s+/g, " ")]),
      ),
    )
    .filter((face) => face["font-family"] === `"${family}"`);
}

/** theme.css's `--font-<name>` stack, as a list of families. */
function fontStack(name: string): string[] {
  const [, value = ""] = new RegExp(`--font-${name}:\\s*([^;]+);`).exec(themeCss) ?? [];
  return value.split(",").map((family) => family.trim().replace(/^"|"$/g, ""));
}

const families = [
  { family: "Bricolage Grotesque", file: "bricolage-grotesque-latin.woff2", stack: "display" },
  { family: "Inter", file: "inter-latin.woff2", stack: "sans" },
];

describe("the fonts", () => {
  it("are loaded with the app's styles", () => {
    expect(appCss).toContain('@import "./fonts/fonts.css";');
  });

  for (const { family, file, stack } of families) {
    it(`sets ${stack} text in ${family}, then its fallback`, () => {
      expect(fontStack(stack).slice(0, 2)).toEqual([family, `${family} fallback`]);
    });

    it(`loads ${family} from the app's own files, swapping it in when it arrives`, () => {
      const faces = fontFaces(family);
      expect(faces.length).toBeGreaterThan(0);
      for (const face of faces) {
        const [, url = ""] = /url\("\.\/([^"]+)"\)/.exec(face.src ?? "") ?? [];
        expect(readdirSync(fontsDir)).toContain(url);
        expect(face["font-display"]).toBe("swap");
      }
      expect(faces.map((face) => face.src)).toContainEqual(expect.stringContaining(file));
    });

    it(`sizes ${family}'s Arial fallback by the metrics of its own file`, async () => {
      const metrics = await readMetrics(pathToFileURL(join(fontsDir, file)));
      const arial = await getMetricsForFamily("Arial");
      if (!metrics || !arial) throw new Error(`no metrics for ${family} or Arial`);
      const expected = generateFontFace(metrics, {
        name: `${family} fallback`,
        font: "Arial",
        metrics: arial,
      });
      const properties = [
        "src",
        "size-adjust",
        "ascent-override",
        "descent-override",
        "line-gap-override",
      ];
      const computed = Object.fromEntries(
        properties.map((property) => {
          const [, value = ""] = new RegExp(`${property}:\\s*([^;]+);`).exec(expected) ?? [];
          return [property, value.replace(/\s+/g, " ")];
        }),
      );
      const [face = {}] = fontFaces(`${family} fallback`);
      expect(Object.fromEntries(properties.map((property) => [property, face[property]]))).toEqual(
        computed,
      );
    });
  }

  it("are never fetched from outside the app", () => {
    for (const css of [fontsCss, themeCss, appCss]) {
      expect(css).not.toMatch(/https?:|\/\/fonts\./);
    }
    const sources = readdirSync(appDir, { recursive: true, encoding: "utf8" })
      .filter((path) => /\.(tsx?|css)$/.test(path) && !path.includes("tests/"))
      .filter((path) =>
        /fonts\.(googleapis|gstatic)\.com/.test(readFileSync(join(appDir, path), "utf8")),
      );
    expect(sources).toEqual([]);
  });
});
