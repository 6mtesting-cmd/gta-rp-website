import Link from "next/link";

import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  COMMUNITY_EVENTS,
  formatEventDate,
  isUpcomingEvent,
  listPastEvents,
} from "@/lib/community-events";
import { getSiteSettings } from "@/lib/settings-store";

export const metadata = {
  title: "Events",
  description:
    "Upcoming community events, town halls, and department sessions for Leonida State.",
};

export default async function EventsPage() {
  const settings = await getSiteSettings();
  const upcoming = COMMUNITY_EVENTS.filter((event) => isUpcomingEvent(event)).sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );
  const past = listPastEvents();

  return (
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="Community"
        title="Events"
        description="Town halls, department intros, and community sessions as we build toward launch."
      />

      <div className="mt-10 grid gap-10">
        <section>
          <h2 className="text-lg font-semibold text-white">Upcoming</h2>
          {upcoming.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">
              No upcoming events right now. Join Discord for the latest
              announcements.
            </p>
          ) : (
            <div className="mt-4 grid gap-4">
              {upcoming.map((event) => (
                <ContentCard key={event.slug}>
                  <time
                    dateTime={event.date}
                    className="text-xs font-medium uppercase tracking-wider text-violet-400"
                  >
                    {formatEventDate(event.date)}
                    {event.time ? ` · ${event.time}` : ""}
                  </time>
                  <h3 className="mt-2 text-xl font-semibold text-white">
                    {event.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                    {event.description}
                  </p>
                  {event.location ? (
                    <p className="mt-3 text-xs text-zinc-500">{event.location}</p>
                  ) : null}
                  {event.href ? (
                    <a
                      href={event.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex text-sm font-semibold text-violet-300 transition hover:text-violet-200"
                    >
                      Event link
                    </a>
                  ) : null}
                </ContentCard>
              ))}
            </div>
          )}
        </section>

        {past.length > 0 ? (
          <section>
            <h2 className="text-lg font-semibold text-white">Past events</h2>
            <div className="mt-4 grid gap-4">
              {past.map((event) => (
                <ContentCard key={event.slug} className="opacity-80">
                  <time
                    dateTime={event.date}
                    className="text-xs font-medium uppercase tracking-wider text-zinc-500"
                  >
                    {formatEventDate(event.date)}
                  </time>
                  <h3 className="mt-2 text-lg font-semibold text-zinc-200">
                    {event.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-500">
                    {event.description}
                  </p>
                </ContentCard>
              ))}
            </div>
          </section>
        ) : null}

        <ContentCard>
          <h2 className="text-lg font-semibold text-white">Stay in the loop</h2>
          <p className="mt-3 text-sm text-zinc-400">
            Event times and details are posted in Discord first. Join the server
            to get reminders and join live sessions.
          </p>
          <a
            href={settings.discordInvite}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex rounded-xl bg-[#5865F2] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#4752C4]"
          >
            Join Discord
          </a>
          <p className="mt-4 text-sm text-zinc-500">
            Also check{" "}
            <Link href="/updates" className="text-violet-300 hover:text-violet-200">
              community updates
            </Link>{" "}
            for major milestones.
          </p>
        </ContentCard>
      </div>
    </PageContainer>
  );
}
