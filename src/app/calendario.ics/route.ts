import { calendarFor } from "@/lib/calendar";

// All of Veneto, at /calendario.ics (ADR-0005).
export const dynamic = "force-static";

export function GET() {
  return calendarFor();
}
