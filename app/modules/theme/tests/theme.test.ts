import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The theme is CSS, so these tests read the entry point, theme.css, and the
// pages that use it, as text.
const appDir = join(import.meta.dirname, "../../..");
const themeCss = readFileSync(join(appDir, "modules/theme/theme.css"), "utf8");
const designMd = readFileSync(join(appDir, "../DESIGN.md"), "utf8");

type Scheme = "light" | "dark";

/** Every `--color-<name>: light-dark(<light>, <dark>)` in theme.css. */
function themeColours(): Map<string, Record<Scheme, string>> {
  const colours = new Map<string, Record<Scheme, string>>();
  for (const [, name = "", value = ""] of themeCss.matchAll(/--color-([a-z-]+):\s*([^;]+);/g)) {
    const [, light, dark] =
      /^light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)$/.exec(value.trim()) ?? [];
    if (!light || !dark) throw new Error(`--color-${name} is not light-dark(#rrggbb, #rrggbb)`);
    colours.set(name, { light, dark });
  }
  return colours;
}

/**
 * The rows of DESIGN.md's table under `heading`, `| \`name\` | \`#light\` | \`#dark\` | ... |`,
 * as name to light and dark, in lower case as theme.css writes them.
 */
function designColours(heading: string): Map<string, Record<Scheme, string>> {
  const start = designMd.indexOf(`\n${heading}\n`);
  if (start < 0) throw new Error(`DESIGN.md has no "${heading}"`);
  const section = designMd.slice(start + 1).split(/\n#{2,3} /)[0] ?? "";
  const colours = new Map<string, Record<Scheme, string>>();
  for (const [, name = "", light = "", dark = ""] of section.matchAll(
    /^\| `([a-z-]+)`[^|]*\| `(#[0-9A-Fa-f]{6})` \| `(#[0-9A-Fa-f]{6})` \|/gm,
  )) {
    colours.set(name, { light: light.toLowerCase(), dark: dark.toLowerCase() });
  }
  return colours;
}

/** The declarations of theme.css's rule for `selector`, in any order. */
function declarations(selector: string): Record<string, string> {
  const rule = themeCss
    .split("}")
    .map((block) => block.split("{"))
    .find(([head = ""]) => head.replace(/\/\*[\s\S]*?\*\//g, "").trim() === selector);
  if (!rule) throw new Error(`theme.css has no rule for ${selector}`);
  return Object.fromEntries(
    (rule[1] ?? "")
      .split(";")
      .map((declaration) => declaration.split(":").map((part) => part.trim()))
      .filter(([property]) => property)
      .map(([property = "", ...value]) => [property, value.join(":")]),
  );
}

/** WCAG 2 relative luminance of a #rrggbb colour. */
function luminance(hex: string): number {
  const channel = (at: number) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function colour(name: string, scheme: Scheme): string {
  const value = themeColours().get(name)?.[scheme];
  if (!value) throw new Error(`theme.css has no --color-${name}`);
  return value;
}

describe("the theme", () => {
  it("names its colours, each with a light and a dark value", () => {
    expect([...themeColours().keys()]).toEqual(
      expect.arrayContaining(["surface", "raised", "ink", "muted", "primary", "on-primary"]),
    );
  });

  it("has every colour DESIGN.md §2.2 names, with its light and dark values", () => {
    const named = designColours("### 2.2 Named colours");
    expect(named.size).toBeGreaterThanOrEqual(22);
    expect(Object.fromEntries(themeColours())).toEqual(Object.fromEntries(named));
  });

  it("takes its accent from DESIGN.md §2.3, Honey", () => {
    const honey = designColours("### 2.3 The accent: Honey");
    expect([...honey.keys()]).toEqual(["accent", "on-accent", "accent-ink", "accent-soft"]);
    for (const [name, value] of honey) expect(themeColours().get(name)).toEqual(value);
    expect(colour("accent", "light")).toBe("#e0a526");
  });

  it("follows the OS setting for light or dark", () => {
    expect(declarations(":root")).toMatchObject({ "color-scheme": "light dark" });
  });

  // A rule, not a style set from script: the build only switches the
  // compiled light-dark() colours beside color-scheme declarations it sees.
  it("pins one scheme when <html> has a data-theme", () => {
    expect(declarations(':root[data-theme="light"]')).toEqual({ "color-scheme": "light" });
    expect(declarations(':root[data-theme="dark"]')).toEqual({ "color-scheme": "dark" });
  });

  it("is dark in the dark scheme and light in the light one", () => {
    for (const name of ["surface", "raised"]) {
      expect(luminance(colour(name, "light"))).toBeGreaterThan(0.8);
      expect(luminance(colour(name, "dark"))).toBeLessThan(0.05);
    }
  });

  it("gives the page, and a dialog on it, the theme's background and text", () => {
    expect(declarations("body")).toMatchObject({
      "background-color": "var(--color-surface)",
      color: "var(--color-ink)",
    });
    expect(declarations("dialog")).toMatchObject({
      "background-color": "var(--color-raised)",
      color: "var(--color-ink)",
    });
  });

  // Text on a background, as DESIGN.md uses them. §9 asks for 4.5:1.
  const textPairs: [text: string, background: string][] = [
    ...(["surface", "raised", "sunken"] as const).flatMap((background) => [
      ["ink", background] as [string, string],
      ["muted", background] as [string, string],
    ]),
    ["on-primary", "primary"],
    ["on-accent", "accent"],
    ["accent-ink", "surface"],
    ["accent-ink", "raised"],
    ["accent-ink", "accent-soft"],
    ["danger", "surface"],
    ["danger", "raised"],
    ["danger", "danger-soft"],
    ["on-danger", "danger-solid"],
    ["ink", "danger-soft"],
    ["ink", "warning-soft"],
  ];
  // A control's edge or the focus ring, on what it sits on. §9 asks for 3:1.
  // `line`, `danger-line` and `warning-line` are decorative edges, not
  // controls', so they aren't held to it.
  const edgePairs: [edge: string, background: string][] = (
    ["surface", "raised", "sunken"] as const
  ).flatMap((background) => [
    ["line-strong", background] as [string, string],
    ["focus", background] as [string, string],
  ]);
  for (const scheme of ["light", "dark"] as const) {
    for (const [text, background] of textPairs) {
      it(`keeps ${text} on ${background} readable in the ${scheme} scheme`, () => {
        expect(contrast(colour(text, scheme), colour(background, scheme))).toBeGreaterThanOrEqual(
          4.5,
        );
      });
    }
    for (const [edge, background] of edgePairs) {
      it(`sets ${edge} apart from ${background} in the ${scheme} scheme`, () => {
        expect(contrast(colour(edge, scheme), colour(background, scheme))).toBeGreaterThanOrEqual(
          3,
        );
      });
    }
  }

  it("measures contrast as WCAG does", () => {
    // DESIGN.md §2.2's own figures.
    expect(contrast(colour("ink", "light"), colour("surface", "light"))).toBeCloseTo(14.7, 1);
    expect(contrast(colour("line-strong", "dark"), colour("raised", "dark"))).toBeCloseTo(3.6, 1);
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
  });

  it("never uses the accent as text, since Honey is too light to read on the page", () => {
    expect(contrast(colour("accent", "light"), colour("surface", "light"))).toBeLessThan(4.5);
    const offenders = pages().filter(([, source]) => /\btext-accent\b(?!-)/.test(source));
    expect(offenders.map(([path]) => path)).toEqual([]);
  });

  it("sets the primary button apart from the page in both schemes", () => {
    for (const scheme of ["light", "dark"] as const) {
      expect(contrast(colour("primary", scheme), colour("surface", scheme))).toBeGreaterThan(3);
    }
  });
});

/** Every .tsx file under app/, as [path, source]. */
function pages(): [string, string][] {
  return readdirSync(appDir, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".tsx"))
    .map((path) => [path, readFileSync(join(appDir, path), "utf8")]);
}

// Tailwind's own palette stays the same in dark mode, so a page that uses it
// stays light. A see-through black backdrop dims the page in either scheme.
const paletteClass =
  /(?<!backdrop:)\b(?:bg|text|border(?:-[xytrbl])?|divide|ring|outline|fill|stroke|placeholder|from|via|to|shadow|decoration)-(?:black|white|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+)\b/g;

describe("the pages", () => {
  it("are found", () => {
    expect(pages().length).toBeGreaterThan(10);
  });

  it("use the theme's colours, not Tailwind's palette", () => {
    const offenders = pages().flatMap(([path, source]) =>
      [...source.matchAll(paletteClass)].map((match) => `${path}: ${match[0]}`),
    );
    expect(offenders).toEqual([]);
  });

  it("only use colour names the theme defines", () => {
    const names = themeColours();
    // The first word of each name (`danger` in `danger-soft`), so that a name
    // the theme doesn't define, such as `text-danger-strong`, is still caught.
    const families = [...new Set([...names.keys()].map((name) => name.split("-")[0]))];
    const used = pages().flatMap(([, source]) =>
      [
        ...source.matchAll(
          new RegExp(`\\b(?:bg|text|border|divide)-((?:${families.join("|")})[a-z-]*)`, "g"),
        ),
      ].map(([, name = ""]) => name),
    );
    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((name) => !names.has(name))).toEqual([]);
  });
});
