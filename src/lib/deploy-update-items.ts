const OVERFLOW_LINE = /^Plus \d+ more improvement/i;

export function dedupeDeployItems(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of items) {
    const trimmed = item.trim();
    if (!trimmed || OVERFLOW_LINE.test(trimmed)) continue;
    const key = trimmed.toLowerCase().replace(/\.$/, "");
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }

  return result;
}
