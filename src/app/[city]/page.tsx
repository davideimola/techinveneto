import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer, Header } from "@/components/Chrome";
import { Stage } from "@/components/Stage";
import { CAPITAL_NAMES, CAPITALS } from "@/lib/cities";
import { getAgenda, getCityCounts, getCommunities, getElsewhere } from "@/lib/content";
import { formatDayNumber, formatMonth } from "@/lib/format";
import { REPO } from "@/lib/site";

// One page per provincial capital, and nothing else under `/` (ADR-0007).
export const dynamicParams = false;

export function generateStaticParams() {
  return CAPITALS.map((city) => ({ city }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city } = await params;
  const name = CAPITAL_NAMES[city];
  return {
    title: `Eventi tech a ${name}`,
    description: `Meetup, serate maker, talk e hackathon a ${name} e provincia, e le community che li organizzano.`,
  };
}

export default async function CityPage({ params }: { params: Promise<{ city: string }> }) {
  const { city } = await params;
  if (!CAPITALS.includes(city)) notFound();
  const [events, communities, counts, others] = await Promise.all([
    getAgenda(city),
    getCommunities(city),
    getCityCounts(),
    getElsewhere(city),
  ]);
  const name = CAPITAL_NAMES[city];

  return (
    <div data-city={city}>
      <Header city={city} />
      <Stage
        events={events}
        city={city}
        counts={counts}
        communityCount={communities.length}
        others={others}
        communities={
          <section className="communities" aria-labelledby="communities">
            <h2 id="communities">Le community di {name}</h2>
            {communities.length === 0 ? (
              <p>
                Non conosciamo ancora nessuna community di {name}.{" "}
                <a href={`${REPO}#add-your-community`}>Aggiungi la tua</a>.
              </p>
            ) : (
              <ul>
                {communities.map(({ organizer, next, last }) => (
                  <li key={organizer.slug}>
                    <h3>
                      {organizer.link ? (
                        <a href={organizer.link}>{organizer.name}</a>
                      ) : (
                        organizer.name
                      )}
                    </h3>
                    <p>{organizer.description}</p>
                    {next && (
                      <p>
                        Prossimo evento:{" "}
                        <Link href={`/eventi/${next.id}`}>
                          {next.title}, {formatDayNumber(next.start)} {formatMonth(next.start)}
                        </Link>
                      </p>
                    )}
                    {last && (
                      <p>
                        Ultimo evento:{" "}
                        <Link href={`/eventi/${last.id}`}>
                          {last.title}, {formatDayNumber(last.start)} {formatMonth(last.start)}
                        </Link>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        }
      >
        <Footer />
      </Stage>
    </div>
  );
}
