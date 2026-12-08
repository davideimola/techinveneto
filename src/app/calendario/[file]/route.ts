import { calendarFor } from "@/lib/calendar";
import { CAPITALS } from "@/lib/cities";

// One City, at /calendario/<city>.ics (ADR-0005).
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return CAPITALS.map((city) => ({ file: `${city}.ics` }));
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  return calendarFor(file.replace(/\.ics$/, ""));
}
