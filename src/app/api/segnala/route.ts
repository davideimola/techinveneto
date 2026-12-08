// The site's *Segnala un evento* form (ADR-0004): checks the Submission, checks Cloudflare
// Turnstile, and opens a GitHub issue in the same shape as the issue form, so one Action
// publishes both once the Moderator approves.

import { z } from "zod";
import { TOPICS } from "../../../../collector/model.ts";
import { CITY_OPTIONS, parseBody, renderBody } from "../../../../collector/submission.ts";

const REPO = "davideimola/techinveneto";

const Input = z.object({
  title: z.string().trim().min(1).max(140),
  start: z.string().trim().max(20),
  end: z.string().trim().max(20).default(""),
  place: z.string().trim().max(200).default(""),
  city: z.enum(CITY_OPTIONS),
  organizer: z.string().trim().min(1).max(100),
  url: z.string().trim().max(500),
  topics: z.array(z.enum(TOPICS)).max(TOPICS.length).default([]),
  description: z.string().trim().max(4000).default(""),
  calendar: z.string().trim().max(500).default(""),
  /** A field people never see: only a bot fills it. */
  website: z.string().max(0).default(""),
  turnstile: z.string().max(4096).default(""),
});

export async function POST(request: Request) {
  const token = process.env.SUBMISSIONS_GITHUB_TOKEN;
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (!token || !turnstileSecret) {
    return problems(503, ["Il modulo non è ancora attivo: segnala l'evento su GitHub."]);
  }

  const input = Input.safeParse(await request.json().catch(() => null));
  if (!input.success) return problems(400, ["Controlla i campi del modulo e riprova."]);
  const { website: _honeypot, turnstile, ...fields } = input.data;

  if (!(await humanEnough(turnstile, turnstileSecret, request))) {
    return problems(400, ["La verifica anti-spam non è passata: ricarica la pagina e riprova."]);
  }

  const body = renderBody(fields);
  const parsed = parseBody(body);
  if (!parsed.ok) return problems(400, parsed.problems.map(capitalize));

  const res = await fetch(`https://api.github.com/repos/${REPO}/issues`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      accept: "application/vnd.github+json",
      "content-type": "application/json",
      "user-agent": "techinveneto",
    },
    body: JSON.stringify({
      title: `Evento: ${fields.title}`,
      body: `${body}\n\n---\n\nSegnalato dal modulo del sito.`,
      labels: ["segnalazione"],
    }),
  });
  if (!res.ok) {
    console.error("GitHub refused the issue", res.status, await res.text());
    return problems(502, ["Non riesco a registrare la segnalazione ora: riprova tra poco."]);
  }
  const issue = (await res.json()) as { number: number; html_url: string };
  return Response.json({ number: issue.number, url: issue.html_url }, { status: 201 });
}

async function humanEnough(token: string, secret: string, request: Request): Promise<boolean> {
  if (!token) return false;
  const form = new URLSearchParams({ secret, response: token });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (ip) form.set("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
  });
  const out = (await res.json().catch(() => ({}))) as { success?: boolean };
  return out.success === true;
}

function problems(status: number, list: string[]) {
  return Response.json({ problems: list }, { status });
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
