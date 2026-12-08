import Link from "next/link";
import { REPO } from "@/lib/site";
import { Mark } from "./Mark";

/** The header, over the night map: the mark lit on the page's City, and the way to propose. */
export function Header({ city, over = "map" }: { city?: string; over?: "map" | "page" }) {
  return (
    <header className={`bar bar-${over}`}>
      <Link className="brand" href="/" aria-label="Tech in Veneto, tutto il Veneto">
        <Mark city={city} ground={over === "map" ? "dark" : "light"} />
        <span>Tech in Veneto</span>
      </Link>
      <nav className="bar-actions" aria-label="Azioni">
        <Link className="button quiet" href="/calendario">
          <CalendarIcon />
          <span className="label-wide">Aggiungi al calendario</span>
          <span className="sr-only label-narrow">Aggiungi al calendario</span>
        </Link>
        <Link className="button quiet" href="/segnala">
          Segnala<span className="label-wide"> un evento</span>
        </Link>
      </nav>
    </header>
  );
}

/**
 * Who runs the site, on its own and in plain sight, then that it belongs to no community it
 * lists (ADR-0001), then where to go next.
 */
export function Footer() {
  return (
    <footer className="foot">
      <div className="foot-credit">
        <Mark size={28} />
        <p className="foot-by">
          Curato da <a href="https://davideimola.dev">Davide Imola</a>
        </p>
      </div>
      <p className="foot-note">
        Tech in Veneto non appartiene a nessuna delle community che elenca: ogni evento porta alla
        pagina di chi lo organizza.
      </p>
      <nav aria-label="Altro su Tech in Veneto">
        <ul className="foot-links">
          <li>
            <Link href="/come-funziona">Come funziona</Link>
          </li>
          <li>
            <Link href="/come-funziona#aggiungi">Aggiungi la tua community</Link>
          </li>
          <li>
            <a href={REPO}>Codice e dati su GitHub</a>
          </li>
        </ul>
      </nav>
    </footer>
  );
}

export function CalendarIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="button-icon">
      <rect
        x="1.5"
        y="2.5"
        width="13"
        height="12"
        rx="1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M1.5 6.5h13M5 1v3M11 1v3" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
