// Fails when a class in a .tsx file under app/ is one DESIGN.md rules out:
// `italic` (§3: "No italics for emphasis") or `font-mono` (§3's only
// typefaces are Bricolage Grotesque and Inter). The review kept removing
// both by hand.
//
// With no arguments it checks every .tsx file under app/ (`npm run check`).
// With paths, as the pre-commit hook passes its staged files, it checks
// those that are .tsx files under app/ and skips the rest. Node runs it
// as it is, stripping the types, so it costs the hook well under a second.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** A class DESIGN.md rules out, and the rule that does. */
const offDesign: Record<string, string> = {
  italic: 'DESIGN.md §3 says "No italics for emphasis". Set it upright.',
  "font-mono":
    "DESIGN.md §3's only typefaces are Bricolage Grotesque and Inter. Use font-display or the default.",
};

export interface OffDesignClass {
  line: number;
  token: string;
  rule: string;
}

/**
 * The off-design classes in a source file: whole class tokens in its
 * double-quoted and template strings, including strings inside a template's
 * `${…}`, with or without variants (`md:italic`) and `!`. A token that only
 * contains one, such as `not-italic`, passes, and so do words outside
 * strings, such as this comment's.
 */
export function offDesignClasses(source: string): OffDesignClass[] {
  const found: OffDesignClass[] = [];
  for (const string of source.matchAll(/"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g)) {
    let offset = string.index + 1;
    for (const word of string[0].slice(1, -1).split(/(\s+)/)) {
      offset += word.length;
      // In a template, a string inside `${…}` leaves its quotes and braces on
      // the words next to them: `${a ? "italic` and `font-mono" : ""}`.
      const token = word.replace(/^[^\w!:-]+|[^\w!-]+$/g, "");
      const utility = token.replace(/^(?:\S*:)?!?/, "").replace(/!$/, "");
      const rule = Object.hasOwn(offDesign, utility) ? offDesign[utility] : undefined;
      if (rule === undefined) continue;
      const line = source.slice(0, offset).split("\n").length;
      found.push({ line, token, rule });
    }
  }
  return found;
}

/** Whether the check covers a file: a .tsx file under app/. */
export function isChecked(path: string): boolean {
  return /^app\/.*\.tsx$/.test(path.replaceAll("\\", "/"));
}

function tsxFilesUnder(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .map((path) => join(dir, path))
    .filter(isChecked);
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const paths = args.length > 0 ? args.filter(isChecked) : tsxFilesUnder("app");
  let failed = false;
  for (const path of paths) {
    for (const { line, token, rule } of offDesignClasses(readFileSync(path, "utf8"))) {
      console.error(`${path}:${line}: the class "${token}" is off-design. ${rule}`);
      failed = true;
    }
  }
  process.exitCode = failed ? 1 : 0;
}
