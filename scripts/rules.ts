// The house rules of AGENTS.md that a machine can check, run on every pull request:
// `pnpm check:rules --base origin/main`, with the pull request's title in PR_TITLE.
//
// - Commits: Conventional Commits, a lowercase subject, no em dash.
// - An Event file is never renamed once written; failing-sources.json is the Collector's alone.
// - A colour lives in docs/brand/tokens.css. A literal that must sit elsewhere carries
//   `allow-literal: <reason>` on its line.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

/** The em dash, spelled out so this file does not contain one. */
const EM_DASH = String.fromCharCode(0x2014);

const CONVENTIONAL =
  /^(feat|fix|chore|docs|refactor|test|ci|build|perf|style|revert)(\([\w-]+\))?!?: [a-z0-9`]/;

export function messageProblems(subjects: string[]): string[] {
  return subjects.flatMap((s) => {
    const out: string[] = [];
    if (!CONVENTIONAL.test(s))
      out.push(`"${s}": not a Conventional Commit with a lowercase subject`);
    if (s.includes(EM_DASH)) out.push(`"${s}": has an em dash`);
    return out;
  });
}

export interface Change {
  /** git's status letter, as `git diff --name-status` prints it (R100 for a rename). */
  status: string;
  path: string;
}

export function changeProblems(changes: Change[]): string[] {
  return changes.flatMap(({ status, path }) => {
    if (status.startsWith("R") && path.startsWith("content/events/"))
      return [`${path}: an Event file is never renamed once written`];
    if (path === "failing-sources.json")
      return [`${path}: written by the Collector only, never in a pull request`];
    return [];
  });
}

/** Files outside the cascade, which may name a colour (AGENTS.md, "Where a colour goes"). */
const LITERAL_HOMES = new Set(["docs/brand/tokens.css", "src/app/layout.tsx", "src/app/icon.svg"]);
const COLOUR = /#[0-9a-fA-F]{3,8}(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab)\(/;

export function literalProblems(files: { path: string; text: string }[]): string[] {
  return files.flatMap(({ path, text }) => {
    if (LITERAL_HOMES.has(path)) return [];
    return text
      .split("\n")
      .flatMap((line, i) =>
        COLOUR.test(line) && !line.includes("allow-literal:")
          ? [`${path}:${i + 1}: a colour literal; spend a token from docs/brand/tokens.css`]
          : []
      );
  });
}

function git(...args: string[]): string {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

function main(): void {
  const i = process.argv.indexOf("--base");
  const base = i >= 0 ? process.argv[i + 1] : "origin/main";
  const range = `${base}...HEAD`;

  const subjects = git("log", "--no-merges", "--format=%s", `${base}..HEAD`)
    .split("\n")
    .filter(Boolean);
  if (process.env.PR_TITLE) subjects.push(process.env.PR_TITLE);

  const changes = git("diff", "--name-status", "-M", range)
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [status, ...paths] = line.split("\t");
      return { status, path: paths[0] };
    });

  const sources = git("ls-files", "src")
    .split("\n")
    .filter((p) => /\.(ts|tsx|css)$/.test(p))
    .map((path) => ({ path, text: readFileSync(path, "utf8") }));

  const problems = [
    ...messageProblems(subjects),
    ...changeProblems(changes),
    ...literalProblems(sources),
  ];
  for (const p of problems) console.error(`✗ ${p}`);
  if (problems.length > 0) process.exit(1);
  console.log("✓ house rules");
}

if (import.meta.url === `file://${process.argv[1]}`) main();
