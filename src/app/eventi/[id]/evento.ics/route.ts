import { eventCalendar } from "@/lib/calendar";
import { getShownEvents } from "@/lib/content";

// One Event as a calendar file, for "Salva nel calendario" (ADR-0005).
export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getShownEvents()).map((e) => ({ id: e.id }));
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return eventCalendar(id);
}
