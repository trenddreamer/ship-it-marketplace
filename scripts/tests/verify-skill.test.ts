import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { towns } from "~/db/schema";

// The verify skill's recipes, which CODING_STANDARDS.md ("The verify skill
// stays true") keeps in step with the app. These catch the drift a test can
// see; the rest is the judgement that rule asks for.
const skill = join(import.meta.dirname, "../../.claude/skills/verify");
const featureFiles = readdirSync(join(skill, "features")).filter((name) => name.endsWith(".md"));
const skillText = readFileSync(join(skill, "SKILL.md"), "utf8");

function feature(name: string) {
  return readFileSync(join(skill, "features", name), "utf8");
}

describe("the verify skill", () => {
  it("lists every feature file in SKILL.md", () => {
    const listed = [...skillText.matchAll(/\]\(\.\/features\/([^)]+)\)/g)].map(
      (match) => match[1] ?? "",
    );

    expect(new Set(listed)).toEqual(new Set(featureFiles));
  });

  it("picks only Towns the Delivery Address offers", () => {
    const picked = featureFiles.flatMap((name) =>
      [...feature(name).matchAll(/select @\$\(ref 'combobox "Town"'\) ([^`\n]+)/g)].map((match) =>
        (match[1] ?? "").trim(),
      ),
    );

    expect(picked.length).toBeGreaterThan(0);
    expect(picked.filter((town) => !(towns as readonly string[]).includes(town))).toEqual([]);
  });

  it("no longer asks for a City or town, which Towns replaced", () => {
    expect(featureFiles.filter((name) => /city or town/i.test(feature(name)))).toEqual([]);
  });
});
