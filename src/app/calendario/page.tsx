import type { Metadata } from "next";
import { Footer, Header } from "@/components/Chrome";
import { CAPITAL_NAMES, CAPITALS } from "@/lib/cities";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Aggiungi al tuo calendario",
  description: "Gli eventi tech del Veneto, o di una sola città, nella tua app del calendario.",
};

export default function CalendarsPage() {
  return (
    <>
      <Header over="page" />
      <main className="page">
        <h1>Aggiungi al tuo calendario</h1>
        <p>
          Copia un link e aggiungilo come calendario in abbonamento: su Google Calendar è
          &ldquo;Altri calendari, Da URL&rdquo;, su Apple Calendario &ldquo;Nuovo calendario in
          abbonamento&rdquo;. Gli eventi si aggiornano da soli, e quelli annullati compaiono
          barrati.
        </p>
        <h2>Tutto il Veneto</h2>
        <CalendarLink href={`${SITE}/calendario.ics`} label="Tutto il Veneto" />
        {CAPITALS.map((city) => (
          // An empty City page links here, to its own Calendar.
          <div key={city} id={city} data-city={city}>
            <h2>{CAPITAL_NAMES[city]}</h2>
            <CalendarLink href={`${SITE}/calendario/${city}.ics`} label={CAPITAL_NAMES[city]} />
          </div>
        ))}
        <Footer />
      </main>
    </>
  );
}

function CalendarLink({ href, label }: { href: string; label: string }) {
  return (
    <p className="copy">
      <input readOnly value={href} aria-label={`Link del calendario: ${label}`} />
      <a className="button" href={href.replace(/^https:/, "webcal:")}>
        Abbonati
      </a>
    </p>
  );
}
