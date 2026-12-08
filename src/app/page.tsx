import { Footer, Header } from "@/components/Chrome";
import { Stage } from "@/components/Stage";
import { getAgenda } from "@/lib/content";

export default async function Home() {
  const events = await getAgenda();
  return (
    <>
      <Header />
      <Stage events={events}>
        <Footer />
      </Stage>
    </>
  );
}
