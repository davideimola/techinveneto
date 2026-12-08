"use client";

// The City in the headline is a button that opens the list of Cities, each with its colour and
// how many Events it has coming (ADR-0007). A disclosure of plain links: keyboard, screen
// readers and phones get what any link gives them, and Escape or a click outside closes it.

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { CAPITAL_NAMES, CAPITALS } from "@/lib/cities";

interface Props {
  city?: string;
  /** Upcoming Events per City slug, and in all of Veneto under `""`. */
  counts: Record<string, number>;
}

export function CityPicker({ city, counts }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const panel = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    addEventListener("keydown", onKey);
    addEventListener("click", onClick);
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("click", onClick);
    };
  }, [open]);

  const label = city ? CAPITAL_NAMES[city] : "tutto il Veneto";
  const options = [{ slug: "", name: "Tutto il Veneto" }].concat(
    CAPITALS.map((slug) => ({ slug, name: CAPITAL_NAMES[slug] }))
  );

  return (
    <span className="city-pick" ref={root}>
      <button
        type="button"
        className="city-button"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen((o) => !o)}
      >
        {label}
        <svg className="city-chevron" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.2" />
        </svg>
        <span className="sr-only">: scegli la città</span>
      </button>
      <span className="city-panel" id={panel} hidden={!open}>
        <span className="city-panel-title">Scegli la città</span>
        <ul>
          {options.map(({ slug, name }) => {
            const current = (city ?? "") === slug;
            const n = counts[slug] ?? 0;
            return (
              <li key={slug || "veneto"} data-city={slug || undefined}>
                <Link
                  href={slug ? `/${slug}` : "/"}
                  scroll={false}
                  aria-current={current ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  <span className={slug ? "swatch" : "swatch swatch-all"} aria-hidden="true" />
                  <span className="city-name">{name}</span>
                  <span className="city-count">
                    {n === 0 ? "nessun evento" : n === 1 ? "1 evento" : `${n} eventi`}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </span>
    </span>
  );
}
