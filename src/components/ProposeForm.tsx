"use client";

// The *Segnala un evento* form (ADR-0004). It posts to /api/segnala, which opens a GitHub issue
// for the Moderator; nothing is published before it is approved.

import Script from "next/script";
import { type FormEvent, useState } from "react";

const CITIES = [
  "Verona",
  "Vicenza",
  "Padova",
  "Venezia",
  "Treviso",
  "Belluno",
  "Rovigo",
  "Online",
  "Altro comune del Veneto",
];

const TOPICS: [string, string][] = [
  ["dev", "Dev"],
  ["maker", "Maker"],
  ["design", "Design"],
  ["dati", "Dati e AI"],
  ["startup", "Startup"],
  ["sicurezza", "Sicurezza"],
];

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

type State =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent"; number: number; url: string }
  | { kind: "problems"; problems: string[] };

export function ProposeForm() {
  const [state, setState] = useState<State>({ kind: "idle" });

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setState({ kind: "sending" });
    const res = await fetch("/api/segnala", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: data.get("title"),
        start: String(data.get("start") ?? "").replace("T", " "),
        end: String(data.get("end") ?? "").replace("T", " "),
        place: data.get("place"),
        city: data.get("city"),
        organizer: data.get("organizer"),
        url: data.get("url"),
        topics: data.getAll("topics"),
        description: data.get("description"),
        calendar: data.get("calendar"),
        website: data.get("website"),
        turnstile: data.get("cf-turnstile-response") ?? "",
      }),
    }).catch(() => undefined);
    const out = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) {
      setState({ kind: "sent", number: out.number, url: out.url });
      form.reset();
    } else {
      setState({
        kind: "problems",
        problems: out.problems ?? ["Non riesco a inviare la segnalazione ora: riprova tra poco."],
      });
    }
    // A token is good for one answer; ask Turnstile for a new one.
    (window as { turnstile?: { reset: () => void } }).turnstile?.reset();
  }

  if (state.kind === "sent") {
    return (
      <div className="form-done" role="status">
        <h2>Grazie, segnalazione ricevuta</h2>
        <p>
          La pubblichiamo dopo un controllo. Puoi seguirla su{" "}
          <a href={state.url}>GitHub, alla issue #{state.number}</a>.
        </p>
        <p>
          <button type="button" className="button quiet" onClick={() => setState({ kind: "idle" })}>
            Segnala un altro evento
          </button>
        </p>
      </div>
    );
  }

  return (
    <form className="propose" onSubmit={submit}>
      {SITE_KEY && (
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
      )}
      <label>
        Titolo
        <input name="title" required maxLength={140} placeholder="Serata aperta: stampa 3D" />
      </label>
      <div className="row">
        <label>
          Inizio
          <input name="start" type="datetime-local" required />
        </label>
        <label>
          Fine <span className="optional">(facoltativa)</span>
          <input name="end" type="datetime-local" />
        </label>
      </div>
      <label>
        Luogo
        <input name="place" maxLength={200} placeholder="311 Verona, Lungadige Galtarossa 21" />
      </label>
      <label>
        Città
        <select name="city" required defaultValue="">
          <option value="" disabled>
            Scegli la città
          </option>
          {CITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Chi lo organizza
        <input name="organizer" required maxLength={100} placeholder="Nome della community" />
      </label>
      <label>
        Link all'evento
        <input name="url" type="url" required placeholder="https://" />
      </label>
      <fieldset>
        <legend>Temi</legend>
        <div className="topics">
          {TOPICS.map(([value, label]) => (
            <label key={value} className="check">
              <input type="checkbox" name="topics" value={value} /> {label}
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        Descrizione <span className="optional">(facoltativa)</span>
        <textarea name="description" rows={5} maxLength={4000} />
      </label>
      <label>
        Calendario pubblico della community <span className="optional">(se c'è)</span>
        <input name="calendar" type="url" placeholder="https://calendar.google.com/..." />
        <span className="hint">Con questo, i prossimi eventi arrivano da soli.</span>
      </label>
      {/* Only a bot fills this. */}
      <label className="hp" aria-hidden="true">
        Sito web
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      {SITE_KEY && <div className="cf-turnstile" data-sitekey={SITE_KEY} data-language="it" />}
      {state.kind === "problems" && (
        <ul className="form-problems" role="alert">
          {state.problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <p className="hint">
        La segnalazione diventa una issue pubblica su GitHub: non scrivere email o numeri di
        telefono.
      </p>
      <button type="submit" className="button" disabled={state.kind === "sending"}>
        {state.kind === "sending" ? "Invio in corso" : "Invia la segnalazione"}
      </button>
    </form>
  );
}
