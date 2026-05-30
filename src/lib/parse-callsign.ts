const CALLSIGN_PATTERN = /^([A-Za-z]-\d{1,3})\s+(.+)$/;

export function parseCallsign(fullName: string): {
  callsign: string | null;
  displayName: string;
} {
  const match = fullName.trim().match(CALLSIGN_PATTERN);

  if (!match) {
    return { callsign: null, displayName: fullName };
  }

  return {
    callsign: match[1].toUpperCase(),
    displayName: match[2].trim(),
  };
}
