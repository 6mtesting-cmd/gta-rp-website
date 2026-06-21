import Link from "next/link";

import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata = {
  title: "About",
  description:
    "Learn who we are, what we offer, and how to get involved in our roleplay community.",
};

export default function AboutPage() {
  return (
    <PageContainer>
      <PageHeader
        eyebrow="About"
        title="About our community"
        description="A welcoming home for players who care about immersive, story-driven roleplay."
      />

      <div className="mt-10 grid gap-6">
        <ContentCard>
          <h2 className="text-xl font-semibold text-white">Who we are</h2>
          <p className="mt-3 text-zinc-300">
            We&apos;re a community of roleplayers who believe the best stories
            come from people, not scripts. Our members come from all walks of
            life and time zones, but we share one thing in common: a love for
            building characters, relationships, and moments that feel real.
          </p>
          <p className="mt-3 text-zinc-400">
            Whatever brought you here, our goal is simple — to give you a place
            where your character matters and your story has room to grow.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">What we offer</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            <li>
              <h3 className="font-medium text-violet-200">
                Immersive roleplay
              </h3>
              <p className="mt-1 text-sm text-zinc-400">
                A focus on character-driven stories where your choices shape
                what happens next.
              </p>
            </li>
            <li>
              <h3 className="font-medium text-violet-200">
                An active community
              </h3>
              <p className="mt-1 text-sm text-zinc-400">
                Friendly members and an organized Discord that keeps everyone
                connected on and off the server.
              </p>
            </li>
            <li>
              <h3 className="font-medium text-violet-200">Fair, clear rules</h3>
              <p className="mt-1 text-sm text-zinc-400">
                Straightforward guidelines and a responsive team that keeps the
                experience consistent for everyone.
              </p>
            </li>
            <li>
              <h3 className="font-medium text-violet-200">
                Room to get involved
              </h3>
              <p className="mt-1 text-sm text-zinc-400">
                Opportunities to join community groups, events, and applications
                as you settle in.
              </p>
            </li>
          </ul>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">
            How to get involved
          </h2>
          <ol className="mt-4 grid gap-4">
            <li className="flex gap-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-sm font-semibold text-violet-300">
                1
              </span>
              <div>
                <h3 className="font-medium text-white">Join the Discord</h3>
                <p className="mt-1 text-sm text-zinc-400">
                  Start by joining our Discord server. It&apos;s where
                  announcements, rules, and the community live.
                </p>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-sm font-semibold text-violet-300">
                2
              </span>
              <div>
                <h3 className="font-medium text-white">
                  Read the rules and create your character
                </h3>
                <p className="mt-1 text-sm text-zinc-400">
                  Review our{" "}
                  <Link href="/rules" className="text-violet-300 hover:text-violet-200">
                    official roleplay rules
                  </Link>
                  , then start shaping the character you want to play.
                </p>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-sm font-semibold text-violet-300">
                3
              </span>
              <div>
                <h3 className="font-medium text-white">Jump in and play</h3>
                <p className="mt-1 text-sm text-zinc-400">
                  Hop in, meet people, and start telling your story. The rest
                  comes naturally.
                </p>
              </div>
            </li>
          </ol>
        </ContentCard>
      </div>
    </PageContainer>
  );
}
