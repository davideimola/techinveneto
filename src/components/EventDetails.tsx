import Link from "next/link";
import { CalendarIcon } from "@/components/Chrome";
import { Description } from "@/components/Description";
import { getAgenda, getEvent, getOrganizers, toView } from "@/lib/content";
import { capitalize, formatFullDate, formatTime } from "@/lib/format";
import { seriesOf } from "@/lib/series";

/**
 * One Event's facts, the same on its own page and in the drawer that opens over the agenda.
 * `heading` lets the drawer label its dialog with the title.
 */
export async function EventDetails({ id, headingId }: { id: string; headingId?: string }) {
  const stored = await getEvent(id);
  if (!stored) return null;
  const organizers = await getOrganizers();
  const e = toView(stored, organizers);
  const organizer = organizers.find((o) => o.slug === e.organizer);
  // Its Series, as it stood when the site was built.
  const series = seriesOf(e, await getAgenda());

  return (
    <article className="event-details" data-city={e.city}>
      <h1 id={headingId}>{e.title}</h1>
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
        {series && (
          <>
            <dt>Altre date</dt>
            <dd>
              {series.rhythm && capitalize(series.rhythm)}
              <ul className="other-dates">
                {series.others.map((o) => (
                  <li key={o.id}>
                    <Link href={`/eventi/${o.id}`}>
                      {formatFullDate(o.start)}, {formatTime(o.start)}
                    </Link>
                  </li>
                ))}
              </ul>
            </dd>
          </>
        )}
        <dt>Dove</dt>
        <dd>{e.place ?? e.cityName}</dd>
        <dt>Organizza</dt>
        <dd>
          {organizer?.link ? <a href={organizer.link}>{e.organizerName}</a> : e.organizerName}
          {e.alsoFrom.length > 0 && `, segnalato anche da ${e.alsoFrom.join(", ")}`}
        </dd>
      </dl>
      <p className="event-actions">
        {e.url ? (
          <a className="button" href={e.url}>
            {actionFor(e.url)}
          </a>
        ) : (
          organizer?.link && (
            <a className="button" href={organizer.link}>
              Vai al sito di {e.organizerName}
            </a>
          )
        )}
        {/* A plain link, not next/link: it downloads a file, it does not navigate. */}
        <a className="button quiet" href={`/eventi/${e.id}/evento.ics`} download>
          <CalendarIcon />
          Salva nel calendario
        </a>
      </p>
      <Description text={stored.description} />
    </article>
  );
}

/**
 * What the button says is what happens next: platforms where one registers say so, Eventbrite
 * says tickets (free ones too), and anything else only promises the Event's page.
 */
export function actionFor(url: string): string {
  let host: string;
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Vai alla pagina dell'evento";
  }
  if (/(^|\.)eventbrite\./.test(host)) return "Prendi il biglietto";
  if (/^(gdg\.community\.dev|meetup\.com|lu\.ma|luma\.com)$/.test(host)) return "Iscriviti";
  return "Vai alla pagina dell'evento";
}
