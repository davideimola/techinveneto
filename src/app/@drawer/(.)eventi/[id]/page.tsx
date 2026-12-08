import { Drawer } from "@/components/Drawer";
import { EventDetails } from "@/components/EventDetails";
import { getShownEvents } from "@/lib/content";

// An Event opened from the agenda: the same address as its page, shown in the drawer over the
// page it was opened from.
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getShownEvents()).map((e) => ({ id: e.id }));
}

export default async function EventDrawer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Drawer labelledBy="drawer-title">
      <EventDetails id={id} headingId="drawer-title" />
    </Drawer>
  );
}
