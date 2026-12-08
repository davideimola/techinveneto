import type { Metadata } from "next";
import { Footer, Header } from "@/components/Chrome";
import { ProposeForm } from "@/components/ProposeForm";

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
        <ProposeForm />
        <h2>La tua community ha un calendario pubblico?</h2>
        <p>
          Allora i tuoi prossimi eventi possono arrivare da soli. Scrivi il link nel modulo, oppure
          aggiungi la community con una <a href={`${REPO}#add-your-community`}>pull request</a>.
          Preferisci GitHub? C'è anche il{" "}
          <a href={`${REPO}/issues/new?template=evento.yml`}>modulo come issue</a>.
        </p>
        <Footer />
      </main>
    </>
  );
}
