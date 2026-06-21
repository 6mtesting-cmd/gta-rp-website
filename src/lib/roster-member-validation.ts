const SHORT_MAX = 60;
const NOTES_MAX = 1000;

export type RosterMemberAddFields = {
  callsign: string | null;
  badgeNumber: string | null;
  notes: string | null;
};

type ValidationResult =
  | { ok: true; fields: RosterMemberAddFields }
  | { ok: false; error: string };

function validateShort(
  value: unknown,
  label: string,
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (value === undefined || value === null) {
    return { ok: true, value: null };
  }
  if (typeof value !== "string") {
    return { ok: false, error: `${label} must be text.` };
  }
  const trimmed = value.trim();
  if (trimmed.length > SHORT_MAX) {
    return {
      ok: false,
      error: `${label} must be ${SHORT_MAX} characters or fewer.`,
    };
  }
  return { ok: true, value: trimmed || null };
}

export function validateRosterMemberAddFields(body: unknown): ValidationResult {
  const payload = (body ?? {}) as Record<string, unknown>;
  const fields: RosterMemberAddFields = {
    callsign: null,
    badgeNumber: null,
    notes: null,
  };

  for (const [key, label] of [
    ["callsign", "Callsign"],
    ["badgeNumber", "Badge number"],
  ] as const) {
    if (key in payload) {
      const result = validateShort(payload[key], label);
      if (!result.ok) return result;
      fields[key] = result.value;
    }
  }

  if ("notes" in payload) {
    const notes = payload.notes;
    if (notes === null || notes === undefined) {
      fields.notes = null;
    } else if (typeof notes === "string") {
      const trimmed = notes.trim();
      if (trimmed.length > NOTES_MAX) {
        return {
          ok: false,
          error: `Notes must be ${NOTES_MAX} characters or fewer.`,
        };
      }
      fields.notes = trimmed || null;
    } else {
      return { ok: false, error: "Notes must be text." };
    }
  }

  return { ok: true, fields };
}
