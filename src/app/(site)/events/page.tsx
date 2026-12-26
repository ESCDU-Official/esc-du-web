import type { Metadata } from "next";
import { EventList } from "@/components/events/event-list";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { pageIntros } from "@/content/site";
import { getEvents } from "@/lib/cms/queries";

const intro = pageIntros.events;

export const metadata: Metadata = {
  title: intro.title,
  description: intro.description,
};

// Events move from upcoming to past without anything being published.
export const revalidate = 3600;

export default async function EventsPage() {
  const { builtAt, events } = await getEvents();
  return (
    <PagePlaceholder {...intro}>
      {events.length ? (
        <EventList builtAt={builtAt} events={events} />
      ) : (
        <p className="mt-14 max-w-xl border-l-2 border-crimson pl-5 leading-relaxed text-charcoal/70">New events will be announced here.</p>
      )}
    </PagePlaceholder>
  );
}
