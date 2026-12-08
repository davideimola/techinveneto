"use client";

// PROTOTYPE (issue #3, branch prototype/phone-layout): throwaway, never merged. Picks the phone
// layout of the Stage with `?v=strip|scroll|2d`, remembered for the tab so moving between
// City pages keeps it. Hidden on the production deployment.

import { useEffect, useState } from "react";

export const VARIANTS = [
  ["strip", "Striscia"],
  ["scroll", "Scorre via"],
  ["2d", "Mappa 2D"],
] as const;
export type Variant = (typeof VARIANTS)[number][0];

const KEY = "prototype-phone-variant";
const EVENT = "prototype-variant";

function read(): Variant {
  const fromUrl = new URLSearchParams(location.search).get("v");
  let stored: string | null = null;
  try {
    stored = sessionStorage.getItem(KEY);
  } catch {}
  const v = [fromUrl, stored].find((x) => VARIANTS.some(([k]) => k === x));
  return (v as Variant | undefined) ?? "strip";
}

function write(v: Variant) {
  try {
    sessionStorage.setItem(KEY, v);
  } catch {}
  const url = new URL(location.href);
  url.searchParams.set("v", v);
  history.replaceState(history.state, "", url);
  dispatchEvent(new Event(EVENT));
}

/** The variant in use, following the switcher. */
export function useVariant(): Variant {
  const [v, setV] = useState<Variant>("strip");
  useEffect(() => {
    const sync = () => setV(read());
    sync();
    // Keep the variant in the address, so a reload or a shared link shows the same one.
    if (new URLSearchParams(location.search).get("v") !== read()) write(read());
    addEventListener(EVENT, sync);
    return () => removeEventListener(EVENT, sync);
  }, []);
  return v;
}

export function PrototypeSwitcher() {
  const v = useVariant();
  const i = VARIANTS.findIndex(([k]) => k === v);
  const step = (d: number) => write(VARIANTS[(i + d + VARIANTS.length) % VARIANTS.length][0]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, [contenteditable]")) return;
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  if (process.env.NEXT_PUBLIC_VERCEL_ENV === "production") return null;
  return (
    <div className="proto-switch" role="toolbar" aria-label="Prototipo: layout del telefono">
      <button type="button" onClick={() => step(-1)} aria-label="Variante precedente">
        ‹
      </button>
      <span>
        <b>{v}</b> {VARIANTS[i]?.[1]}
      </span>
      <button type="button" onClick={() => step(1)} aria-label="Variante successiva">
        ›
      </button>
    </div>
  );
}
