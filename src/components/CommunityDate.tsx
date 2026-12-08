"use client";

// A community's date on its City page: its next Event, or, once that is over or when it has
// none, its last one. Decided in the browser, because the next Event may have ended since the
// build, and the page above it may already say the City has nothing coming.

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatDayNumber, formatMonth } from "@/lib/format";

interface Dated {
  id: string;
  title: string;
  start: string;
  end: string;
  cancelled?: boolean;
}

export function CommunityDate({ next, last }: { next?: Dated; last?: Dated }) {
  const [now, setNow] = useState<number | undefined>(undefined);
  useEffect(() => setNow(Date.now()), []);

  const nextOver = next && now !== undefined && Date.parse(next.end) < now;
  if (next && !nextOver) return <Line label="Prossimo evento" event={next} />;
  // A Cancelled Event did not happen, so it is never when the community last met.
  const shown = next && !next.cancelled ? next : last;
  return shown ? <Line label="Ultimo evento" event={shown} /> : null;
}

function Line({ label, event }: { label: string; event: Dated }) {
  return (
    <p>
      {label}:{" "}
      <Link href={`/eventi/${event.id}`}>
        {event.title}, {formatDayNumber(event.start)} {formatMonth(event.start)}
      </Link>
    </p>
  );
}
