import Link from "next/link";

import { ContentCard } from "@/components/layout/ContentCard";
import {
  formatEventDate,
  type CommunityEvent,
} from "@/lib/community-events";

type UpcomingEventsStripProps = {
  events: CommunityEvent[];
};

export function UpcomingEventsStrip({ events }: UpcomingEventsStripProps) {
  if (events.length === 0) return null;

  return (
    <section>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Upcoming events</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Town halls, department intros, and community sessions on Discord.
          </p>
        </div>
        <Link
          href="/events"
          className="text-sm font-semibold text-violet-300 transition hover:text-violet-200"
        >
          View all events
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {events.map((event) => (
          <ContentCard key={event.id ?? event.slug}>
            <time
              dateTime={event.date}
              className="text-xs font-medium uppercase tracking-wider text-violet-400"
            >
              {formatEventDate(event.date)}
              {event.time ? ` · ${event.time}` : ""}
            </time>
            <h3 className="mt-2 text-lg font-semibold text-white">{event.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              {event.description}
            </p>
            {event.location ? (
              <p className="mt-3 text-xs text-zinc-500">{event.location}</p>
            ) : null}
          </ContentCard>
        ))}
      </div>
    </section>
  );
}
