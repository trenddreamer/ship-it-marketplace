import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isChecked, offDesignClasses } from "../check-design-classes";

describe("offDesignClasses", () => {
  it("finds italic and font-mono as whole class tokens, with their lines", () => {
    const source = [
      "export function Empty() {",
      '  return <p className="mt-4 italic text-muted">No products yet</p>;',
      "}",
      'const code = "font-mono text-sm";',
    ].join("\n");

    expect(offDesignClasses(source)).toEqual([
      { line: 2, token: "italic", rule: expect.stringContaining("No italics for emphasis") },
      { line: 4, token: "font-mono", rule: expect.stringContaining("DESIGN.md") },
    ]);
  });

  it("finds them behind variants and !, and in template strings", () => {
    const source = "const c = `px-2 md:italic\n  hover:!font-mono italic!`;";

    expect(offDesignClasses(source).map(({ line, token }) => ({ line, token }))).toEqual([
      { line: 1, token: "md:italic" },
      { line: 2, token: "hover:!font-mono" },
      { line: 2, token: "italic!" },
    ]);
  });

  it("finds them in strings inside a template's expressions", () => {
    const source =
      'const c = `mt-4 ${empty ? "italic text-muted" : ""} ${mono ? "font-mono" : ""}`;';

    expect(offDesignClasses(source).map(({ token }) => token)).toEqual(["italic", "font-mono"]);
  });

  it("passes classes that only contain the word, and words outside strings", () => {
    const source = [
      '<p className="not-italic font-monospace-ish text-muted">x</p>',
      "// No italic here, nor font-mono.",
      "<p>Set in italic? Never.</p>",
      "const a = 'italic';",
    ].join("\n");

    expect(offDesignClasses(source)).toEqual([]);
  });

  it("names DESIGN.md in every rule", () => {
    const found = offDesignClasses('"italic font-mono"');

    expect(found).toHaveLength(2);
    for (const { rule } of found) expect(rule).toContain("DESIGN.md");
  });
});

describe("isChecked", () => {
  it("covers .tsx files under app/ only", () => {
    expect(isChecked("app/routes/home.tsx")).toBe(true);
    expect(isChecked("app/components/field.tsx")).toBe(true);
    expect(isChecked("app/modules/theme/theme.css")).toBe(false);
    expect(isChecked("app/db/schema.ts")).toBe(false);
    expect(isChecked("DESIGN.md")).toBe(false);
    expect(isChecked("e2e/helpers.tsx")).toBe(false);
  });
});

/** A checkout with one route, whose source is given. */
function checkout(route: string) {
  const dir = mkdtempSync(join(tmpdir(), "design-classes-"));
  mkdirSync(join(dir, "app", "routes"), { recursive: true });
  writeFileSync(join(dir, "app", "routes", "page.tsx"), route);
  return dir;
}

describe("the script", () => {
  const script = join(import.meta.dirname, "..", "check-design-classes.ts");
  const run = (args: string[], cwd?: string) =>
    spawnSync(process.execPath, [script, ...args], { cwd, encoding: "utf8" });

  it("fails a class DESIGN.md rules out anywhere under app/, naming the file, line and rule", () => {
    const dir = checkout('export const P = () => (\n  <p className="italic">x</p>\n);\n');

    const result = run([], dir);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('app/routes/page.tsx:2: the class "italic" is off-design.');
    expect(result.stderr).toContain("No italics for emphasis");
  });

  it("fails a staged file under app/ that has one", () => {
    const dir = checkout('<p className="font-mono">x</p>');

    const result = run(["app/routes/page.tsx"], dir);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("DESIGN.md");
  });

  it("passes today's app/", () => {
    const result = run([]);

    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  });

  it("skips paths it doesn't cover, as the hook passes every staged file", () => {
    const dir = checkout('<p className="italic">x</p>');
    writeFileSync(join(dir, "notes.tsx"), '<p className="italic">x</p>');

    expect(run(["notes.tsx", "README.md"], dir).status).toBe(0);
  });
});
