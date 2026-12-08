import type { Metadata } from "next";
import { Footer, Header } from "@/components/Chrome";

export const metadata: Metadata = {
  title: "Segnala un evento",
  description: "Proponi un evento tech in Veneto: lo pubblichiamo dopo un controllo.",
};

const REPO = "https://github.com/davideimola/techinveneto";

export default function ProposePage() {
  return (
    <>
      <Header over="page" />
      <main className="page">
        <h1>Segnala un evento</h1>
        <p>
          Organizzi un evento tech in Veneto, o ne conosci uno che qui manca? Segnalalo: lo
          pubblichiamo dopo un controllo.
        </p>
        <p>
          <a className="button" href={`${REPO}/issues/new?template=evento.yml`}>
            Segnala su GitHub
          </a>
        </p>
        <p>
          Per ora le segnalazioni passano da GitHub; presto ci sarà un modulo qui, senza bisogno di
          un account.
        </p>
        <h2>La tua community ha un calendario pubblico?</h2>
        <p>
          Allora i tuoi prossimi eventi possono arrivare da soli. Aggiungi la community con una{" "}
          <a href={`${REPO}#add-your-community`}>pull request</a>, oppure scrivi il link del
          calendario nella segnalazione.
        </p>
        <Footer />
      </main>
    </>
  );
}
