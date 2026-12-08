"use client";

// The map and the agenda, which talk to each other: scrolling the agenda lights the day being
// read on the map, hovering an Event pulses its column, and choosing a City on either opens its
// page (ADR-0007, docs/brand/README.md).

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { CAPITAL_NAMES } from "@/lib/cities";
import type { EventView } from "@/lib/content";
import {
  capitalize,
  formatDayNumber,
  formatMonth,
  formatTime,
  formatWeekday,
  relativeDay,
  romeDay,
} from "@/lib/format";
import { collapseSeries, type SeriesEntry, type SeriesInfo } from "@/lib/series";
import { CityPicker } from "./CityPicker";
import { PrototypeSwitcher, useVariant } from "./PrototypeSwitcher";
import { StaticMap } from "./StaticMap";
// PROTOTYPE (issue #3): the three phone layouts, below 960px only.
import "./prototype-phone.css";

// three.js is the heaviest thing on the page: it loads after the agenda, and until it has drawn
// its first frame (or for good, without WebGL) the 2D map stands in.
const HeroMap = dynamic(() => import("./HeroMap").then((m) => m.HeroMap), { ssr: false });

interface Props {
  events: EventView[];
  city?: string;
  /** Upcoming Events per City, for the City picker. */
  counts: Record<string, number>;
  /** What goes under the agenda: a City page's communities. */
  children?: ReactNode;
}

export function Stage({ events, city, counts, children }: Props) {
  const router = useRouter();
  // The server renders every Event it was built with; the browser drops the ones already over.
  const [now, setNow] = useState<number | undefined>(undefined);
  useEffect(() => setNow(Date.now()), []);
  // Topics the visitor chose; none chosen is all of them.
  const [topics, setTopics] = useState<string[]>([]);
  const offered = useMemo(
    () => TOPICS.filter(([t]) => events.some((e) => e.topics.includes(t))),
    [events]
  );
  const upcoming = useMemo(
    () =>
      events.filter(
        (e) =>
          (!now || Date.parse(e.end) >= now) &&
          (topics.length === 0 || e.topics.some((t) => topics.includes(t)))
      ),
    [events, now, topics]
  );
  // A Series is one entry, at its next date: the agenda and the map show it once.
  const entries = useMemo(() => collapseSeries(upcoming), [upcoming]);
  const days = useMemo(() => groupByDay(entries), [entries]);
  const months = useMemo(() => groupByMonth(days), [days]);
  const today = romeDay(new Date(now ?? Date.now()));

  const [currentDay, setCurrentDay] = useState<string | undefined>(days[0]?.day);
  const [hoverId, setHoverId] = useState<string | undefined>();
  const daysRef = useRef<HTMLDivElement>(null);

  // PROTOTYPE (issue #3): which phone layout, and whether this is a phone at all.
  const variant = useVariant();
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(max-width: 959px)");
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const stageRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  // PROTOTYPE, "strip": the map is fixed on top and shrinks from its full height to a strip as
  // the page scrolls; the agenda starts where the full map ends, so nothing jumps. The full
  // height is taken once per width, so the phone's address bar coming and going moves nothing.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !narrow || variant !== "strip") return;
    let full = 0;
    let width = 0;
    const measure = () => {
      if (innerWidth === width) return;
      width = innerWidth;
      full = Math.round(innerHeight * 0.58);
      stage.style.setProperty("--map-full", `${full}px`);
      onScroll();
    };
    const onScroll = () => {
      const strip = Math.round(innerHeight * 0.22);
      const h = Math.max(strip, full - scrollY);
      stage.style.setProperty("--map-h", `${h}px`);
      stage.dataset.shrunk = h <= strip ? "true" : "false";
    };
    measure();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", measure);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", measure);
      stage.style.removeProperty("--map-full");
      stage.style.removeProperty("--map-h");
    };
  }, [narrow, variant]);

  // The day being read is the last one whose heading has passed the reading line.
  useEffect(() => {
    const root = daysRef.current;
    if (!root) return;
    const onScroll = () => {
      // Just under the header on a wide screen; on a phone, just under the map strip and the
      // City and Topics bar (PROTOTYPE).
      const line =
        innerWidth >= 960
          ? 180
          : (mapRef.current?.getBoundingClientRect().bottom ?? 0) +
            (barRef.current?.offsetHeight ?? 0) +
            24;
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

  // An Event open in the drawer: its column pulses and the camera goes to its City.
  const pathname = usePathname();
  const openId = pathname.startsWith("/eventi/")
    ? decodeURIComponent(pathname.slice(8))
    : undefined;
  const openEvent = openId ? upcoming.find((e) => e.id === openId) : undefined;

  const go = (slug: string | undefined) => router.push(slug ? `/${slug}` : "/", { scroll: false });
  // The map shows the next month; further out, a column a week would wind into a spiral.
  const mapEvents = useMemo(() => {
    const until = (now ?? Date.now()) + 31 * 24 * 60 * 60 * 1000;
    return entries
      .filter((e) => Date.parse(e.start) < until)
      .map((e) => ({ id: e.id, city: e.city, day: romeDay(e.start) }));
  }, [entries, now]);
  const lit = entries.filter((e) => romeDay(e.start) === currentDay).length;
  const monthCounts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const e of mapEvents) out[e.city] = (out[e.city] ?? 0) + 1;
    return out;
  }, [mapEvents]);
  const [map3d, setMap3d] = useState<"loading" | "ready" | "failed">("loading");
  const mapCity = openEvent && openEvent.city !== "online" ? openEvent.city : city;
  // PROTOTYPE: on a phone, "scroll" and "2d" stop following the agenda: the next day stays lit.
  const follows = !narrow || variant === "strip";
  const flat = narrow && variant === "2d";

  return (
    <div className="stage" ref={stageRef} data-v={variant}>
      <section className="map" ref={mapRef} aria-label="Mappa degli eventi">
        {(flat || map3d !== "ready") && <StaticMap city={mapCity} counts={monthCounts} />}
        {!flat && map3d !== "failed" && (
          <HeroMap
            events={mapEvents}
            city={mapCity}
            currentDay={follows ? currentDay : days[0]?.day}
            hoverId={openId ?? hoverId}
            onPickCity={go}
            onReady={() => setMap3d("ready")}
            onFail={() => setMap3d("failed")}
          />
        )}
        <div className="title">
          <h1>
            {/* "a Verona", but "in tutto il Veneto": a City takes "a", the region "in". */}
            Eventi tech {city ? "a" : "in"} <CityPicker city={city} counts={counts} />
          </h1>
          <p className="lede">
            Meetup, serate maker, talk e hackathon, dai calendari delle community. Clicca una
            provincia sulla mappa per vederne gli eventi.
          </p>
          {/* Who runs the site, where it is seen without scrolling (ADR-0001). */}
          <p className="credit">
            Curato da <a href="https://davideimola.dev">Davide Imola</a>, indipendente dalle
            community che elenca.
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
        {/* PROTOTYPE: on a phone the headline leaves the map for the top of the agenda. */}
        <div className="phone-title">
          <h1>Eventi tech {city ? `a ${CAPITAL_NAMES[city]}` : "in tutto il Veneto"}</h1>
          <p className="lede">
            Meetup, serate maker, talk e hackathon, dai calendari delle community.
          </p>
          <p className="credit">
            Curato da <a href="https://davideimola.dev">Davide Imola</a>, indipendente dalle
            community che elenca.
          </p>
        </div>
        {/* PROTOTYPE: City and Topics in one bar that sticks at the top of the agenda. */}
        <div className="phone-bar" ref={barRef}>
          <span className="phone-only">
            <CityPicker city={city} counts={counts} />
          </span>
          {offered.length > 1 && (
            <fieldset className="topic-filter">
              <legend className="sr-only">Filtra per tema</legend>
              {offered.map(([t, label]) => {
                const on = topics.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setTopics(on ? topics.filter((x) => x !== t) : [...topics, t])}
                  >
                    {label}
                  </button>
                );
              })}
              {topics.length > 0 && (
                <button type="button" className="topic-clear" onClick={() => setTopics([])}>
                  Tutti i temi
                </button>
              )}
            </fieldset>
          )}
        </div>
        <div ref={daysRef}>
          {days.length === 0 && (
            <p className="empty">
              Nessun evento in programma qui per ora. <Link href="/segnala">Segnalane uno</Link>.
            </p>
          )}
          {months.map(({ month, days: monthDays }) => (
            <section key={month} className="month" aria-labelledby={`m-${month}`}>
              <h2 className="month-title" id={`m-${month}`}>
                {monthTitle(month)}
              </h2>
              {monthDays.map(({ day, events: dayEvents }) => (
                <section key={day} className="day" data-day={day} aria-labelledby={`d-${day}`}>
                  <h3 className="date" id={`d-${day}`}>
                    <span className="num">{formatDayNumber(`${day}T12:00:00Z`)}</span>
                    <span className="when">{relativeDay(day, today)}</span>
                  </h3>
                  <ul className="events">
                    {dayEvents.map((e) => (
                      <li
                        key={e.id}
                        className={`event${e.cancelled ? " cancelled" : ""}${e.id === (openId ?? hoverId) ? " lit" : ""}`}
                        data-city={e.city}
                        onMouseEnter={() => setHoverId(e.id)}
                        onMouseLeave={() => setHoverId(undefined)}
                      >
                        <span className="time">{formatTime(e.start)}</span>
                        <div>
                          <h4>
                            <Link href={`/eventi/${e.id}`}>{e.title}</Link>
                            {e.cancelled && <span className="flag">Annullato</span>}
                          </h4>
                          {e.series && <p className="rhythm">{seriesLine(e.series)}</p>}
                          <p className="who">
                            <strong>{e.organizerName}</strong>,{" "}
                            <span className="pin" aria-hidden="true" />
                            {e.cityName}
                            {e.alsoFrom.length > 0 && (
                              <span className="also">
                                , segnalato anche da {e.alsoFrom.join(", ")}
                              </span>
                            )}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </section>
          ))}
        </div>
        {children}
      </main>
      <PrototypeSwitcher />
    </div>
  );
}

/** The closed list of Topics (GLOSSARY), with the words the interface shows. */
const TOPICS: [string, string][] = [
  ["dev", "Dev"],
  ["maker", "Maker"],
  ["design", "Design"],
  ["dati", "Dati e AI"],
  ["startup", "Startup"],
  ["sicurezza", "Sicurezza"],
];

type Entry = SeriesEntry<EventView>;

/** `Ogni 2° e 4° giovedì`, or, for dates with no rhythm, how many more there are. */
function seriesLine({ rhythm, more }: SeriesInfo): string {
  if (rhythm) return capitalize(rhythm);
  return `Anche in altre ${more} date`;
}

function groupByMonth(days: { day: string; events: Entry[] }[]) {
  const map = new Map<string, typeof days>();
  for (const d of days) {
    const month = d.day.slice(0, 7);
    map.set(month, [...(map.get(month) ?? []), d]);
  }
  return [...map.entries()].map(([month, list]) => ({ month, days: list }));
}

/** `2026-12` → `Dicembre 2026`. */
function monthTitle(month: string): string {
  const name = formatMonth(`${month}-15T12:00:00Z`);
  return `${capitalize(name)} ${month.slice(0, 4)}`;
}

function groupByDay(events: Entry[]) {
  const map = new Map<string, Entry[]>();
  for (const e of events) {
    const day = romeDay(e.start);
    map.set(day, [...(map.get(day) ?? []), e]);
  }
  return [...map.entries()].map(([day, list]) => ({ day, events: list }));
}
