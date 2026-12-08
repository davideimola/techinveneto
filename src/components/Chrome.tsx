import Link from "next/link";
import { Mark } from "./Mark";

/** The header, over the night map: the mark lit on the page's City, and the way to propose. */
export function Header({ city, over = "map" }: { city?: string; over?: "map" | "page" }) {
  return (
    <header className={`bar bar-${over}`}>
      <Link className="brand" href="/" aria-label="Tech in Veneto, tutto il Veneto">
        <Mark city={city} ground={over === "map" ? "dark" : "light"} />
        <span>Tech in Veneto</span>
      </Link>
      <Link className="button quiet" href="/segnala">
        Segnala un evento
      </Link>
    </header>
  );
}

/** Who runs the site, and that it belongs to no community it lists (ADR-0001). */
export function Footer() {
  return (
    <footer className="foot">
      <p>
        Tech in Veneto è curato da <a href="https://davideimola.dev">Davide Imola</a> e non
        appartiene a nessuna delle community che elenca. Ogni evento porta alla pagina di chi lo
        organizza.
      </p>
      <p>
        <Link href="/calendario">Aggiungi gli eventi al tuo calendario</Link>.{" "}
        <a href="https://github.com/davideimola/techinveneto">Il codice e i dati sono su GitHub</a>,
        e la tua community può aggiungersi con una pull request.
      </p>
    </footer>
  );
}
