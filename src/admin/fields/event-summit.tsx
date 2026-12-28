import { Link } from "@payloadcms/ui";
import type { UIFieldServerProps } from "payload";
import { isStopped } from "../../content/summits";

/** In the editor of an event: the published Summit that it belongs to, and what that changes on the event's page. */
export async function EventSummit({ id, req }: UIFieldServerProps) {
  if (!id || !req.user) return null;
  const { docs } = await req.payload.find({
    collection: "summits",
    depth: 0,
    pagination: false,
    select: { registration: { source: true }, state: true, title: true },
    where: { and: [{ event: { equals: id } }, { _status: { equals: "published" } }] },
  });
  if (!docs.length) return null;
  return (
    <section className="escdu-uses" aria-labelledby="escdu-event-summit">
      <h3 id="escdu-event-summit">Part of a Summit</h3>
      {docs.map(({ id: summit, registration, state, title }) => (
        <p key={summit}>
          <Link href={`${req.payload.config.routes.admin}/collections/summits/${summit}`} prefetch={false}>
            {title}
          </Link>
          {". "}
          {isStopped(state)
            ? `It is ${state}, so this event’s page offers no registration and no link to join online, whatever is entered here.`
            : registration?.source === "summit"
              ? "It has a registration of its own, which this event’s page uses instead of the one entered here."
              : registration?.source === "event"
                ? "People register for it with the link entered here."
                : "It says that there is no registration."}
        </p>
      ))}
    </section>
  );
}
