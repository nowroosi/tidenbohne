/**
 * Client address for rate limiting. In production the storefront is only
 * reachable through Cloudflare (tunnel), which sets CF-Connecting-IP and
 * overwrites any value a client sends. X-Forwarded-For is a fallback for
 * other proxies: its first entries come from the client and can be forged,
 * so only the last one (added by the nearest proxy) counts.
 */
export function clientIp(headers: Headers): string {
  const cloudflare = headers.get("cf-connecting-ip")?.trim();
  if (cloudflare) return cloudflare;
  const forwarded = headers
    .get("x-forwarded-for")
    ?.split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
  return forwarded?.at(-1) ?? "local";
}
