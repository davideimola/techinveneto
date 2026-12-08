import { Footer, Header } from "@/components/Chrome";
import { Stage } from "@/components/Stage";
import { getAgenda, getCityCounts } from "@/lib/content";

export default async function Home() {
  const [events, counts] = await Promise.all([getAgenda(), getCityCounts()]);
  return (
    <>
      <Header />
      <Stage events={events} counts={counts}>
        <Footer />
      </Stage>
    </>
  );
}
