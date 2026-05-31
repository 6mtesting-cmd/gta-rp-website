// Small, adjustable built-in word list used to keep user-supplied bios tasteful.
// Matching is whole-word and case-insensitive, so "class" never trips on "ass".
export const PROFANITY_WORDS = [
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "dick",
  "piss",
  "cunt",
  "slut",
  "whore",
  "retard",
  "nigger",
  "faggot",
] as const;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Word boundaries (\b) make this whole-word: "ass" matches only as a standalone
// token, not inside "class" or "assignment".
const PROFANITY_REGEX = new RegExp(
  `\\b(?:${PROFANITY_WORDS.map(escapeRegExp).join("|")})\\b`,
  "i",
);

export function containsProfanity(text: string): boolean {
  if (!text) return false;
  return PROFANITY_REGEX.test(text);
}
