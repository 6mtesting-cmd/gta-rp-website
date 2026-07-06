"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  ROSTER_STATUSES,
  ROSTER_STATUS_LABELS,
  type RosterMemberCard,
  type RosterMemberEdit,
  type RosterMemberStatus,
  type RosterPageData,
} from "@/lib/roster-types";
import { RoleColorCardBorder } from "@/components/RoleColorCardBorder";
import { cn } from "@/lib/cn";
import { roleColorNameStyle, roleColorPillStyle } from "@/lib/discord-role-colors";
import { groupRosterMembersByRank } from "@/lib/roster-rank-groups";
import { AddMemberForm } from "@/components/roster/AddMemberForm";
import { RedactedName } from "@/components/profile/RedactedName";
import { RosterMemberRow } from "@/components/roster/RosterMemberRow";

type RosterViewProps = {
  data: RosterPageData;
  editing: boolean;
};

type EditableFields = {
  rank: string;
  callsign: string;
  badgeNumber: string;
  status: RosterMemberStatus;
  notes: string;
  hidden: boolean;
  sortOrder: number;
};

function toEditable(member: RosterMemberCard): EditableFields {
  return {
    rank: member.rank ?? "",
    callsign: member.callsign ?? "",
    badgeNumber: member.badgeNumber ?? "",
    status: member.status,
    notes: member.notes ?? "",
    hidden: member.hidden,
    sortOrder: member.sortOrder,
  };
}

function nullable(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function RosterView({ data, editing }: RosterViewProps) {
  const router = useRouter();
  const { roster, permissions } = data;
  const isPolice = roster.slug === "police";
  const canEditStaffFields = permissions.canEditStaffFields;
  const canAddRemove = permissions.canAddRemove;

  const [members, setMembers] = useState<RosterMemberCard[]>(data.members);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  function patchLocal(memberId: number, fields: EditableFields) {
    setMembers((current) =>
      current.map((member) =>
        member.id === memberId
          ? {
              ...member,
              rank: nullable(fields.rank),
              callsign: isPolice ? nullable(fields.callsign) : member.callsign,
              badgeNumber: isPolice
                ? nullable(fields.badgeNumber)
                : member.badgeNumber,
              status: fields.status,
              notes: nullable(fields.notes),
              hidden: fields.hidden,
              sortOrder: fields.sortOrder,
            }
          : member,
      ),
    );
  }

  async function handleSave(memberId: number, fields: EditableFields) {
    setBusyId(memberId);
    setError(null);
    try {
      const payload: RosterMemberEdit = {};
      if (isPolice) {
        payload.callsign = nullable(fields.callsign);
        payload.badgeNumber = nullable(fields.badgeNumber);
      } else {
        payload.rank = nullable(fields.rank);
      }
      if (canEditStaffFields) {
        if (isPolice) {
          payload.rank = nullable(fields.rank);
        }
        payload.status = fields.status;
        payload.notes = nullable(fields.notes);
        payload.hidden = fields.hidden;
        payload.sortOrder = Number.isFinite(fields.sortOrder)
          ? fields.sortOrder
          : 0;
      }
      const response = await fetch(
        `/api/rosters/${roster.id}/members/${memberId}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(result.error ?? "Failed to save member.");
      }
      patchLocal(memberId, fields);
      router.refresh();
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Failed to save member.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(memberId: number, name: string) {
    if (
      !window.confirm(
        `Remove ${name || "this member"} from ${roster.name}? This cannot be undone.`,
      )
    ) {
      return;
    }

    setBusyId(memberId);
    setError(null);
    try {
      const response = await fetch(
        `/api/rosters/${roster.id}/members/${memberId}`,
        { method: "DELETE", credentials: "include" },
      );
      if (!response.ok) {
        const result = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(result.error ?? "Failed to remove member.");
      }
      setMembers((current) =>
        current.filter((member) => member.id !== memberId),
      );
      router.refresh();
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : "Failed to remove member.",
      );
    } finally {
      setBusyId(null);
    }
  }

  const visibleCount = editing
    ? members.length
    : members.filter((member) => !member.hidden).length;

  const rankGroups = useMemo(() => {
    const visible = editing
      ? members
      : members.filter((member) => !member.hidden);
    return groupRosterMembersByRank(visible, data.rankOrder);
  }, [members, editing, data.rankOrder]);

  return (
    <div className="mt-8 space-y-5">
      <p className="text-sm text-zinc-500">
        {visibleCount}{" "}
        {visibleCount === 1 ? "member" : "members"}
      </p>

      {error ? (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      ) : null}

      {editing && canAddRemove ? (
        <AddMemberForm rosterId={roster.id} isPolice={isPolice} />
      ) : null}

      {editing && !canAddRemove ? (
        <p className="rounded-lg border border-border bg-white/[0.03] px-4 py-3 text-sm text-zinc-400">
          Members are added automatically from Discord. You can update callsigns
          and badge numbers below.
        </p>
      ) : null}

      {visibleCount === 0 ? (
        <p className="rounded-2xl border border-border bg-surface px-4 py-8 text-center text-sm text-zinc-500">
          No members on this roster yet.
        </p>
      ) : (
        <div className="space-y-8">
          {rankGroups.map((group) => {
            const groupColor = data.rankColorMap[group.rank] ?? null;
            const pillStyle = roleColorPillStyle(groupColor);

            return (
            <section key={group.rank}>
              <div className="mb-3 flex items-center gap-3">
                <span
                  className={cn(
                    "shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                    pillStyle ? null : "text-white",
                  )}
                  style={pillStyle}
                  suppressHydrationWarning
                >
                  {group.rank}
                </span>
                <span className="shrink-0 text-xs text-zinc-500">
                  {group.members.length}{" "}
                  {group.members.length === 1 ? "member" : "members"}
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {group.members.map((member) => (
                  <li key={member.id}>
                    {editing ? (
                      <EditableMemberRow
                        member={member}
                        isPolice={isPolice}
                        canEditStaffFields={canEditStaffFields}
                        canAddRemove={canAddRemove}
                        busy={busyId === member.id}
                        onSave={handleSave}
                        onRemove={handleRemove}
                      />
                    ) : (
                      <RosterMemberRow
                        member={member}
                        isPolice={isPolice}
                        showRank={false}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

type EditableMemberRowProps = {
  member: RosterMemberCard;
  isPolice: boolean;
  canEditStaffFields: boolean;
  canAddRemove: boolean;
  busy: boolean;
  onSave: (memberId: number, fields: EditableFields) => void;
  onRemove: (memberId: number, name: string) => void;
};

function EditableMemberRow({
  member,
  isPolice,
  canEditStaffFields,
  canAddRemove,
  busy,
  onSave,
  onRemove,
}: EditableMemberRowProps) {
  const [fields, setFields] = useState<EditableFields>(() => toEditable(member));

  function update<K extends keyof EditableFields>(
    key: K,
    value: EditableFields[K],
  ) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  const idBase = `member-${member.id}`;
  const displayName = member.name || "Unknown member";
  const redacted = Boolean(member.isClassified);
  const showRoleBorder = Boolean(member.roleColor);
  const showRoleNameColor = showRoleBorder && !redacted;

  return (
    <RoleColorCardBorder
      color={member.roleColor}
      enabled={showRoleBorder}
      radiusClass="rounded-xl"
    >
      <div className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">
          <RedactedName
            name={displayName}
            className={`font-semibold ${
              showRoleNameColor
                ? "role-name-shimmer bg-clip-text text-transparent"
                : "text-white"
            }`}
            style={showRoleNameColor ? roleColorNameStyle(member.roleColor) : undefined}
          />
        </h3>
        <span className="text-xs text-zinc-600">
          {redacted ? "Compartment: [ CLASSIFIED ]" : `ID: ${member.discordId}`}
        </span>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {canEditStaffFields ? (
          <div>
            <label
              htmlFor={`${idBase}-rank`}
              className="block text-xs font-medium text-zinc-400"
            >
              Rank
            </label>
            <input
              id={`${idBase}-rank`}
              type="text"
              value={fields.rank}
              onChange={(event) => update("rank", event.target.value)}
              disabled={busy}
              className="mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
            />
          </div>
        ) : member.rank ? (
          <div>
            <span className="block text-xs font-medium text-zinc-400">
              Rank
            </span>
            <p className="mt-1 text-sm text-zinc-200">{member.rank}</p>
          </div>
        ) : null}
        {isPolice ? (
          <>
            <div>
              <label
                htmlFor={`${idBase}-callsign`}
                className="block text-xs font-medium text-zinc-400"
              >
                Callsign
              </label>
              <input
                id={`${idBase}-callsign`}
                type="text"
                value={fields.callsign}
                onChange={(event) => update("callsign", event.target.value)}
                disabled={busy}
                className="mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
              />
            </div>
            <div>
              <label
                htmlFor={`${idBase}-badge`}
                className="block text-xs font-medium text-zinc-400"
              >
                Badge number
              </label>
              <input
                id={`${idBase}-badge`}
                type="text"
                value={fields.badgeNumber}
                onChange={(event) => update("badgeNumber", event.target.value)}
                disabled={busy}
                className="mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
              />
            </div>
          </>
        ) : null}
        {canEditStaffFields ? (
          <>
            <div>
              <label
                htmlFor={`${idBase}-status`}
                className="block text-xs font-medium text-zinc-400"
              >
                Status
              </label>
              <select
                id={`${idBase}-status`}
                value={fields.status}
                onChange={(event) =>
                  update("status", event.target.value as RosterMemberStatus)
                }
                disabled={busy}
                className="mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
              >
                {ROSTER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {ROSTER_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor={`${idBase}-sort`}
                className="block text-xs font-medium text-zinc-400"
              >
                Sort order
              </label>
              <input
                id={`${idBase}-sort`}
                type="number"
                value={fields.sortOrder}
                onChange={(event) =>
                  update("sortOrder", event.target.valueAsNumber || 0)
                }
                disabled={busy}
                className="mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
              />
            </div>
            <div className="flex items-end">
              <label
                htmlFor={`${idBase}-hidden`}
                className="flex items-center gap-2 text-sm text-zinc-300"
              >
                <input
                  id={`${idBase}-hidden`}
                  type="checkbox"
                  checked={fields.hidden}
                  onChange={(event) => update("hidden", event.target.checked)}
                  disabled={busy}
                  className="h-4 w-4 rounded border-border bg-white/[0.04] accent-violet-500 disabled:opacity-50"
                />
                Hidden from public
              </label>
            </div>
          </>
        ) : null}
      </div>

      {canEditStaffFields ? (
        <div className="mt-4">
          <label
            htmlFor={`${idBase}-notes`}
            className="block text-xs font-medium text-zinc-400"
          >
            Notes (staff only)
          </label>
          <textarea
            id={`${idBase}-notes`}
            rows={2}
            value={fields.notes}
            onChange={(event) => update("notes", event.target.value)}
            disabled={busy}
            className="mt-1 w-full rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-violet-500/50 focus:outline-none disabled:opacity-50"
          />
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => onSave(member.id, fields)}
          className="rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {busy ? "Saving..." : "Save"}
        </button>
        {canAddRemove ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onRemove(member.id, member.name)}
            className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
          >
            Remove
          </button>
        ) : null}
      </div>
      </div>
    </RoleColorCardBorder>
  );
}
