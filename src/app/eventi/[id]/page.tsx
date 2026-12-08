import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer, Header } from "@/components/Chrome";
import { EventDetails } from "@/components/EventDetails";
import { EventJsonLd } from "@/components/EventJsonLd";
import { CAPITALS } from "@/lib/cities";
import { cityName, getEvent, getOrganizers, getShownEvents } from "@/lib/content";
import { formatFullDate, formatTime } from "@/lib/format";

// The Event's own page, for a link opened directly: from a chat, a search, a calendar. Opened
// from the agenda, the same address shows in the drawer instead (`@drawer/(.)eventi`).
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
  const e = await getEvent(id);
  if (!e) notFound();
  const hasPage = CAPITALS.includes(e.city);
  const organizer = (await getOrganizers()).find((o) => o.slug === e.organizer);

  return (
    <div data-city={e.city}>
      <Header city={hasPage ? e.city : undefined} over="page" />
      <main className="page">
        <p>
          <Link href={hasPage ? `/${e.city}` : "/"}>
            Tutti gli eventi {hasPage ? `di ${cityName(e.city)}` : "del Veneto"}
          </Link>
        </p>
        <EventDetails id={id} />
        <EventJsonLd e={e} organizer={organizer} />
        <Footer />
      </main>
    </div>
  );
}
