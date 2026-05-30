"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

type RosterTab = "staff" | "police";

type RosterTabsProps = {
  activeTab: RosterTab;
};

const TABS: { id: RosterTab; label: string }[] = [
  { id: "staff", label: "Staff" },
  { id: "police", label: "Police" },
];

export function RosterTabs({ activeTab }: RosterTabsProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function tabHref(tab: RosterTab) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    return `${pathname}?${params.toString()}`;
  }

  return (
    <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;

        return (
          <Link
            key={tab.id}
            href={tabHref(tab.id)}
            className={`rounded-lg px-5 py-2.5 text-sm font-medium transition ${
              isActive
                ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-900/30"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
