export const REDACTED_DISPLAY_NAME = "[ REDACTED ]";
export const REDACTED_AVATAR_INITIAL = "█";

export function shouldRedactIdentity(
  isClassified: boolean,
  subjectDiscordId: string,
  viewerDiscordId: string | null | undefined,
  options?: { revealToSelf?: boolean },
): boolean {
  if (!isClassified) return false;
  if (options?.revealToSelf && viewerDiscordId === subjectDiscordId) {
    return false;
  }
  return true;
}

export function resolveDisplayName(
  name: string,
  isClassified: boolean,
  subjectDiscordId: string,
  viewerDiscordId: string | null | undefined,
  options?: { revealToSelf?: boolean },
): string {
  if (
    shouldRedactIdentity(
      isClassified,
      subjectDiscordId,
      viewerDiscordId,
      options,
    )
  ) {
    return REDACTED_DISPLAY_NAME;
  }
  return name;
}

export function resolveDisplayInitial(
  name: string,
  isClassified: boolean,
  subjectDiscordId: string,
  viewerDiscordId: string | null | undefined,
  options?: { revealToSelf?: boolean },
): string {
  if (
    shouldRedactIdentity(
      isClassified,
      subjectDiscordId,
      viewerDiscordId,
      options,
    )
  ) {
    return REDACTED_AVATAR_INITIAL;
  }

  return name.slice(0, 1).toUpperCase() || "?";
}

export function isRedactedDisplayName(name: string): boolean {
  return name === REDACTED_DISPLAY_NAME;
}
