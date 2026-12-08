"use client";

// The drawer an Event opens in, over the agenda, with the map still in sight. The address is
// the Event's own (`/eventi/<id>`), so it can be shared; closing goes back, so Back and Escape
// both close it.

import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";

export function Drawer({ children, labelledBy }: { children: ReactNode; labelledBy: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  // A soft navigation elsewhere leaves this slot as it was; show it only on an Event's address.
  const open = pathname.startsWith("/eventi/");

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && router.back();
    addEventListener("keydown", onKey);
    document.documentElement.classList.add("drawer-open");
    return () => {
      removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("drawer-open");
      previous?.focus();
    };
  }, [open, router]);

  if (!open) return null;
  return (
    <div className="drawer-root">
      <button
        type="button"
        className="drawer-backdrop"
        aria-label="Chiudi"
        tabIndex={-1}
        onClick={() => router.back()}
      />
      <div
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        ref={panel}
      >
        <button type="button" className="drawer-close" onClick={() => router.back()}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.8" />
          </svg>
          <span className="sr-only">Chiudi</span>
        </button>
        {children}
      </div>
    </div>
  );
}
