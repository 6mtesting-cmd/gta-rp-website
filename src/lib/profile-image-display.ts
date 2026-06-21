const NEXT_IMAGE_HOSTS = new Set([
  "cdn.discordapp.com",
  "media.discordapp.net",
  "images-ext-1.discordapp.net",
  "i.imgur.com",
  "imgur.com",
]);

export const RECOMMENDED_BANNER_SIZE = "1500×500 or larger (3:1 ratio)";

function supabaseHostnames(): Set<string> {
  const hosts = new Set<string>();
  for (const key of ["SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"] as const) {
    const value = process.env[key]?.trim();
    if (!value) continue;
    try {
      hosts.add(new URL(value).hostname);
    } catch {
      // Ignore invalid env values.
    }
  }
  return hosts;
}

export function isAnimatedImageUrl(url: string): boolean {
  return /\.gif(\?|$)/i.test(url);
}

export function supportsNextImageOptimization(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    if (NEXT_IMAGE_HOSTS.has(hostname)) return true;
    if (hostname.endsWith(".supabase.co")) return true;
    return supabaseHostnames().has(hostname);
  } catch {
    return false;
  }
}
