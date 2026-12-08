import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer, Header } from "@/components/Chrome";
import { Description } from "@/components/Description";
import { CAPITALS } from "@/lib/cities";
import { getEvent, getOrganizers, getShownEvents, toView } from "@/lib/content";
import { formatFullDate, formatTime } from "@/lib/format";

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getShownEvents()).map((e) => ({ id: e.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const e = await getEvent(id);
  if (!e) return {};
  return {
    title: e.title,
    description: `${formatFullDate(e.start)}, ${formatTime(e.start)}${e.place ? `, ${e.place}` : ""}.`,
  };
}

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const stored = await getEvent(id);
  if (!stored) notFound();
  const organizers = await getOrganizers();
  const e = toView(stored, organizers);
  const organizer = organizers.find((o) => o.slug === e.organizer);
  const hasPage = CAPITALS.includes(e.city);

  return (
    <div data-city={e.city}>
      <Header city={hasPage ? e.city : undefined} over="page" />
      <main className="page">
        <p>
          <Link href={hasPage ? `/${e.city}` : "/"}>
            Tutti gli eventi {hasPage ? `di ${e.cityName}` : "del Veneto"}
          </Link>
        </p>
        <h1>{e.title}</h1>
        {e.cancelled && (
          <p>
            <strong className="flag">Annullato</strong> dall'organizzatore.
          </p>
        )}
        <dl className="facts">
          <dt>Quando</dt>
          <dd>
            {formatFullDate(e.start)}, {formatTime(e.start)} - {formatTime(e.end)}
          </dd>
          <dt>Dove</dt>
          <dd>{e.place ? `${e.place}` : e.cityName}</dd>
          <dt>Organizza</dt>
          <dd>
            {organizer?.link ? <a href={organizer.link}>{e.organizerName}</a> : e.organizerName}
            {e.alsoFrom.length > 0 && `, segnalato anche da ${e.alsoFrom.join(", ")}`}
          </dd>
        </dl>
        {e.url && (
          <p>
            <a className="button" href={e.url}>
              Vai alla pagina dell'evento
            </a>
          </p>
        )}
        <Description text={stored.description} />
        <Footer />
      </main>
    </div>
  );
}
