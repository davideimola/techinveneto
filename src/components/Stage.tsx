"use client";

// The map and the agenda, which talk to each other: scrolling the agenda lights the day being
// read on the map, hovering an Event pulses its column, and choosing a City on either opens its
// page (ADR-0007, docs/brand/README.md).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { CAPITAL_NAMES, CAPITALS } from "@/lib/cities";
import type { EventView } from "@/lib/content";
import {
  formatDayNumber,
  formatMonth,
  formatTime,
  formatWeekday,
  relativeDay,
  romeDay,
} from "@/lib/format";
import { HeroMap } from "./HeroMap";

interface Props {
  events: EventView[];
  city?: string;
  /** What goes under the agenda: a City page's communities. */
  children?: ReactNode;
}

export function Stage({ events, city, children }: Props) {
  const router = useRouter();
  // The server renders every Event it was built with; the browser drops the ones already over.
  const [now, setNow] = useState<number | undefined>(undefined);
  useEffect(() => setNow(Date.now()), []);
  const upcoming = useMemo(
    () => (now ? events.filter((e) => Date.parse(e.end) >= now) : events),
    [events, now]
  );
  const days = useMemo(() => groupByDay(upcoming), [upcoming]);
  const today = romeDay(new Date(now ?? Date.now()));

  const [currentDay, setCurrentDay] = useState<string | undefined>(days[0]?.day);
  const [hoverId, setHoverId] = useState<string | undefined>();
  const daysRef = useRef<HTMLDivElement>(null);

  // The day being read is the last one whose heading has passed the reading line.
  useEffect(() => {
    const root = daysRef.current;
    if (!root) return;
    const onScroll = () => {
      // Just under the header on a wide screen; just under the sticky map on a phone.
      const line = innerWidth >= 960 ? 180 : innerHeight * 0.62 + 80;
      let best: string | undefined;
      for (const s of root.querySelectorAll<HTMLElement>("[data-day]")) {
        if (!best || s.getBoundingClientRect().top < line) best = s.dataset.day;
      }
      setCurrentDay(best);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  const go = (slug: string | undefined) => router.push(slug ? `/${slug}` : "/", { scroll: false });
  // The map shows the next month; further out, a column a week would wind into a spiral.
  const mapEvents = useMemo(() => {
    const until = (now ?? Date.now()) + 31 * 24 * 60 * 60 * 1000;
    return upcoming
      .filter((e) => Date.parse(e.start) < until)
      .map((e) => ({ id: e.id, city: e.city, day: romeDay(e.start) }));
  }, [upcoming, now]);
  const lit = upcoming.filter((e) => romeDay(e.start) === currentDay).length;

  return (
    <div className="stage">
      <section className="map" aria-label="Mappa degli eventi">
        <HeroMap
          events={mapEvents}
          city={city}
          currentDay={currentDay}
          hoverId={hoverId}
          onPickCity={go}
        />
        <div className="title">
          <h1>
            Eventi tech a{" "}
            <span className="city-pick">
              <label htmlFor="city" className="sr-only">
                Città
              </label>
              <select
                id="city"
                className="city-select"
                value={city ?? ""}
                onChange={(e) => go(e.target.value || undefined)}
              >
                <option value="">tutto il Veneto</option>
                {CAPITALS.map((slug) => (
                  <option key={slug} value={slug}>
                    {CAPITAL_NAMES[slug]}
                  </option>
                ))}
              </select>
            </span>
          </h1>
          <p className="lede">
            Meetup, serate maker, talk e hackathon, dai calendari delle community. Clicca una
            provincia sulla mappa per vederne gli eventi.
          </p>
          {currentDay && (
            <p className="day-chip">
              {formatWeekday(`${currentDay}T12:00:00Z`)}{" "}
              {formatDayNumber(`${currentDay}T12:00:00Z`)} {formatMonth(`${currentDay}T12:00:00Z`)}:{" "}
              {lit} {lit === 1 ? "evento" : "eventi"} in mappa
            </p>
          )}
        </div>
      </section>

      <main className="agenda">
        <div ref={daysRef}>
          {days.length === 0 && (
            <p className="empty">
              Nessun evento in programma qui per ora. <Link href="/segnala">Segnalane uno</Link>.
            </p>
          )}
          {days.map(({ day, events: dayEvents }, i) => (
            <section
              key={day}
              className={`day${day === currentDay ? " current" : ""}`}
              data-day={day}
              aria-label={`${formatWeekday(`${day}T12:00:00Z`)} ${formatDayNumber(`${day}T12:00:00Z`)} ${formatMonth(`${day}T12:00:00Z`)}`}
            >
              <h2 className="date">
                <span className="num">{formatDayNumber(`${day}T12:00:00Z`)}</span>
                <span className="when">{relativeDay(day, today)}</span>
                {(i === 0 || day.slice(0, 7) !== days[i - 1].day.slice(0, 7)) && (
                  <span className="month">{formatMonth(`${day}T12:00:00Z`)}</span>
                )}
              </h2>
              <ul className="events">
                {dayEvents.map((e) => (
                  <li
                    key={e.id}
                    className={`event${e.cancelled ? " cancelled" : ""}${e.id === hoverId ? " lit" : ""}`}
                    data-city={e.city}
                    onMouseEnter={() => setHoverId(e.id)}
                    onMouseLeave={() => setHoverId(undefined)}
                  >
                    <span className="time">{formatTime(e.start)}</span>
                    <div>
                      <h3>
                        <Link href={`/eventi/${e.id}`}>{e.title}</Link>
                        {e.cancelled && <span className="flag">Annullato</span>}
                      </h3>
                      <p className="who">
                        <strong>{e.organizerName}</strong>,{" "}
                        <span className="pin" aria-hidden="true" />
                        {e.cityName}
                        {e.alsoFrom.length > 0 && (
                          <span className="also">, segnalato anche da {e.alsoFrom.join(", ")}</span>
                        )}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        {children}
      </main>
    </div>
  );
}

function groupByDay(events: EventView[]) {
  const map = new Map<string, EventView[]>();
  for (const e of events) {
    const day = romeDay(e.start);
    map.set(day, [...(map.get(day) ?? []), e]);
  }
  return [...map.entries()].map(([day, list]) => ({ day, events: list }));
}
