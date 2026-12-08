import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// AGENTS.md: an Adapter is written against the platform's real responses, and one of them is
// kept as its test fixture. Every `adapter` the Source schema accepts must have a test that
// reads from collector/fixtures/.
const schema = readFileSync(new URL("../organizers.ts", import.meta.url), "utf8");
const adapters = [...schema.matchAll(/adapter: z\.literal\("([\w-]+)"\)/g)].map((m) => m[1]);

describe("every Adapter", () => {
  it("is found in the Source schema", () => {
    expect(adapters.length).toBeGreaterThan(0);
  });

  it.each(adapters)("%s has a test that reads a recorded response", (adapter) => {
    const test = new URL(`./${adapter}.test.ts`, import.meta.url);
    expect(existsSync(test), `collector/adapters/${adapter}.test.ts`).toBe(true);
    expect(readFileSync(test, "utf8")).toContain("../fixtures/");
  });
});
