import Link from "next/link";
import { Footer, Header } from "@/components/Chrome";

export default function NotFound() {
  return (
    <>
      <Header over="page" />
      <main className="page">
        <h1>Questa pagina non c'è</h1>
        <p>
          Forse l'evento è passato o è stato tolto da chi lo organizzava.{" "}
          <Link href="/">Guarda gli eventi in programma</Link>.
        </p>
        <Footer />
      </main>
    </>
  );
}
