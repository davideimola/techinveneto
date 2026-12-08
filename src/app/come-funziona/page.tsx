import type { Metadata } from "next";
import Link from "next/link";
import { Footer, Header } from "@/components/Chrome";
import { getOrganizers } from "@/lib/content";
import { REPO } from "@/lib/site";

export const metadata: Metadata = {
  title: "Come funziona",
  description:
    "Da dove arrivano gli eventi di Tech in Veneto, come aggiungere la tua community e come correggere un evento.",
};

/**
 * What the site is and where its Events come from, written for whoever runs a community: how to
 * get in, how to fix an Event, who is behind it. The counts are read from `organizers/` at build.
 */
export default async function HowItWorksPage() {
  const organizers = await getOrganizers();
  const sources = organizers.reduce((n, o) => n + o.sources.length, 0);

  return (
    <>
      <Header over="page" />
      <main className="page how">
        <h1>Come funziona</h1>
        <p className="how-lead">
          Tech in Veneto mette in un posto solo gli eventi tech del Veneto: meetup, serate maker,
          talk, hackathon. Non organizza eventi e non appartiene a nessuna community: legge i
          calendari pubblici di chi li organizza, e ogni evento porta alla sua pagina originale.
        </p>
        <p className="how-tally">
          {organizers.length} community, {sources} calendari letti ogni mezz&rsquo;ora
        </p>

        <h2>Da dove arrivano gli eventi</h2>
        <p>
          Ogni mezz&rsquo;ora il sito rilegge i calendari pubblici delle community: Google Calendar
          e gli altri calendari iCal, i gruppi Meetup, le pagine dei GDG. Quando un evento cambia
          lì, cambia anche qui. Se viene annullato compare barrato, e se sparisce dal calendario di
          chi lo organizza sparisce anche da qui.
        </p>
        <p>
          Lo stesso evento arriva spesso da più parti, perché una community ripubblica quelli di
          un&rsquo;altra. Qui compare una volta sola, descritto da chi lo organizza.
        </p>
        <p>
          Gli eventi che arrivano dal modulo <Link href="/segnala">Segnala un evento</Link> sono
          pubblicati solo dopo un controllo.
        </p>

        <h2 id="aggiungi">Aggiungi la tua community</h2>
        <p>
          Se la tua community ha un calendario pubblico, i suoi eventi arrivano da soli: non devi
          segnalarli uno per uno. Ci servono:
        </p>
        <ul className="how-needs">
          <li>il nome e la città, o il comune;</li>
          <li>una riga che dica di cosa vi occupate;</li>
          <li>il link al sito o alla pagina principale;</li>
          <li>
            il link al calendario pubblico: un Google Calendar o un altro calendario iCal, il gruppo
            su Meetup, la pagina su gdg.community.dev.
          </li>
        </ul>
        <p>
          Il modo più semplice: <Link href="/segnala">segnala uno dei vostri prossimi eventi</Link>{" "}
          e scrivi il link al calendario nel modulo. Insieme all&rsquo;evento aggiungiamo la
          community. Se usi GitHub, puoi anche aprire una{" "}
          <a href={`${REPO}#add-your-community`}>pull request</a> con il file della community: il
          controllo legge subito il calendario e ti dice se funziona.
        </p>
        <p>
          Niente calendario pubblico? La community compare lo stesso nella pagina della sua città, e
          i suoi eventi si segnalano con il modulo.
        </p>

        <h2 id="correggi">Se un evento è sbagliato</h2>
        <p>
          Correggilo dove l&rsquo;hai pubblicato: entro mezz&rsquo;ora si corregge anche qui. Se
          l&rsquo;errore c&rsquo;è solo qui (la città sbagliata, un doppione, un evento che non
          c&rsquo;entra), <a href={`${REPO}/issues/new`}>apri una segnalazione su GitHub</a> e lo
          sistemiamo a mano. La correzione resta, anche quando il calendario viene riletto.
        </p>

        <h2>Chi c&rsquo;è dietro</h2>
        <p>
          Lo cura <a href="https://davideimola.dev">Davide Imola</a>, come progetto personale e
          indipendente. Non ci sono pubblicità né account, e le visite si contano in forma anonima,
          senza cookie. Codice e dati sono pubblici <a href={REPO}>su GitHub</a>: ogni evento è un
          file che chiunque può leggere.
        </p>
        <Footer />
      </main>
    </>
  );
}
