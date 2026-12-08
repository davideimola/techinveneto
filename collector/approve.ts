// `node collector/approve.ts <issue.json>`: an approved Submission becomes an Event file
// (ADR-0004). Run by the Action when the Moderator adds the `approvato` label; it prints the
// Event's id, or the problems to fix in the issue and exits with 1.

import { readFile, writeFile } from "node:fs/promises";
import { loadOrganizers } from "./organizers.ts";
import { readEvents, writeEvent } from "./store.ts";
import { parseBody, toEvent } from "./submission.ts";

const [issuePath] = process.argv.slice(2);
const issue = JSON.parse(await readFile(issuePath, "utf8")) as { number: number; body: string };

const parsed = parseBody(issue.body ?? "");
if (!parsed.ok) {
  await writeFile("approve-problems.md", parsed.problems.map((p) => `- ${p}`).join("\n"));
  console.error(parsed.problems.join("\n"));
  process.exit(1);
}

const existing = await readEvents("content/events");
const already = existing.find((e) =>
  e.sources.some((s) => s.source === "segnalazioni/issue" && s.externalId === `#${issue.number}`)
);
if (already) {
  console.log(already.id);
  process.exit(0);
}

const event = toEvent(
  parsed.submission,
  issue.number,
  await loadOrganizers("organizers"),
  new Set(existing.map((e) => e.id))
);
await writeEvent("content/events", event);
console.log(event.id);
