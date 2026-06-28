"use client";

import { useEffect, useMemo, useState } from "react";

import { cn } from "@/lib/cn";
import type { ProfilePageData } from "@/lib/profile-types";
import type { AppNotification } from "@/lib/notification-types";
import { ContentCard } from "@/components/layout/ContentCard";
import { ProfileActivityFeed } from "@/components/profile/ProfileActivityFeed";
import { UserCardList } from "@/components/profile/UserCardList";
import { formatDate } from "@/components/profile/format-date";

type ProfileTabsProps = {
  data: ProfilePageData;
};

type TabId =
  | "about"
  | "activity"
  | "applications"
  | "followers"
  | "following"
  | "notifications";

type TabDef = {
  id: TabId;
  label: string;
};

const APP_STATUS_COLORS: Record<string, string> = {
  pending: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
  accepted: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  denied: "text-red-400 border-red-500/30 bg-red-500/10",
  under_review: "text-blue-400 border-blue-500/30 bg-blue-500/10",
};

export function ProfileTabs({ data }: ProfileTabsProps) {
  const { profile, viewer, applications, followers, following, activity } = data;

  const tabs: TabDef[] = useMemo(() => {
    const next: TabDef[] = [{ id: "about", label: "About" }];

    if (viewer.canViewActivity) {
      next.push({ id: "activity", label: `Activity (${activity.length})` });
    }

    if (viewer.canViewApplications && applications) {
      next.push({
        id: "applications",
        label: `Applications (${applications.length})`,
      });
    }

    if (viewer.canViewFollowers) {
      next.push({ id: "followers", label: `Followers (${followers.length})` });
    }

    if (viewer.canViewFollowing) {
      next.push({ id: "following", label: `Following (${following.length})` });
    }

    if (viewer.canViewNotifications) {
      next.push({ id: "notifications", label: "Notifications" });
    }

    return next;
  }, [
    activity.length,
    applications,
    followers.length,
    following.length,
    viewer.canViewActivity,
    viewer.canViewApplications,
    viewer.canViewFollowers,
    viewer.canViewFollowing,
    viewer.canViewNotifications,
  ]);

  const [active, setActive] = useState<TabId>("about");

  useEffect(() => {
    if (!tabs.some((tab) => tab.id === active)) {
      setActive("about");
    }
  }, [active, tabs]);

  return (
    <div className="space-y-5">
      <div
        className="-mx-1 overflow-x-auto px-1 pb-1 sm:mx-0 sm:overflow-visible sm:pb-0"
        role="tablist"
        aria-label="Profile sections"
      >
        <div className="flex min-w-max gap-1 rounded-2xl border border-border bg-surface p-1 sm:min-w-0 sm:flex-wrap">
          {tabs.map((tab) => {
            const selected = active === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActive(tab.id)}
                className={cn(
                  "shrink-0 rounded-xl px-3.5 py-2 text-sm font-medium transition sm:shrink",
                  selected
                    ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white"
                    : "text-zinc-400 hover:bg-white/5 hover:text-white",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <ContentCard>
        {active === "about" ? (
          viewer.canViewBio ? (
            profile.bio ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
                {profile.bio}
              </p>
            ) : (
              <p className="text-sm text-zinc-500">No bio provided yet.</p>
            )
          ) : (
            <p className="text-sm text-zinc-500">This bio is private.</p>
          )
        ) : null}

        {active === "activity" && viewer.canViewActivity ? (
          <ProfileActivityFeed items={activity} />
        ) : null}

        {active === "applications" && applications ? (
          applications.length === 0 ? (
            <p className="text-sm text-zinc-500">No applications yet.</p>
          ) : (
            <ul className="space-y-3">
              {applications.map((app) => (
                <li
                  key={app.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white/[0.03] p-4"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{app.role}</p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Applied {formatDate(app.createdAt)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium uppercase",
                      APP_STATUS_COLORS[app.status] ?? APP_STATUS_COLORS.pending,
                    )}
                  >
                    {app.status.replace("_", " ")}
                  </span>
                </li>
              ))}
            </ul>
          )
        ) : null}

        {active === "followers" && viewer.canViewFollowers ? (
          <UserCardList
            users={followers}
            emptyLabel="No followers yet."
          />
        ) : null}

        {active === "following" && viewer.canViewFollowing ? (
          <UserCardList
            users={following}
            emptyLabel="Not following anyone yet."
          />
        ) : null}

        {active === "notifications" ? <NotificationsTab /> : null}
      </ContentCard>
    </div>
  );
}

function NotificationsTab() {
  const [loaded, setLoaded] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/notifications", {
          credentials: "include",
        });
        if (!active) return;
        if (response.ok) {
          const data = (await response.json()) as {
            notifications: AppNotification[];
          };
          setNotifications(data.notifications ?? []);
        }
      } catch {
        // Leave the list empty on failure.
      } finally {
        if (active) setLoaded(true);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (!loaded) {
    return (
      <div className="py-6 text-center">
        <p className="text-sm text-zinc-500">Loading...</p>
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className="py-6 text-center">
        <p className="text-sm text-zinc-500">No notifications yet.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {notifications.map((notification) => {
        const content = (
          <div className="flex items-start gap-3">
            {!notification.read ? (
              <span
                className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                aria-hidden
              />
            ) : (
              <span className="mt-1.5 h-2 w-2 flex-shrink-0" aria-hidden />
            )}
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-sm",
                  notification.read ? "text-zinc-400" : "text-white",
                )}
              >
                {notification.message}
              </p>
              <p className="mt-0.5 text-xs text-zinc-500">
                {formatDate(notification.createdAt)}
              </p>
            </div>
          </div>
        );

        return (
          <li
            key={notification.id}
            className={cn(
              "rounded-xl border border-border p-4",
              notification.read ? "bg-white/[0.03]" : "bg-white/[0.05]",
            )}
          >
            {notification.link ? (
              <a href={notification.link} className="block">
                {content}
              </a>
            ) : (
              content
            )}
          </li>
        );
      })}
    </ul>
  );
}
