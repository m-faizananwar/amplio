/**
 * Who clicked a tracked link, by address and country.
 *
 * The site is served by Vercel behind Cloudflare. Vercel then sees Cloudflare's own
 * address, and the visitor's is in a header that Cloudflare adds. Anybody can send that
 * header, so it only counts when the request really came through Cloudflare.
 */

/** https://www.cloudflare.com/ips-v4 */
const CLOUDFLARE_IPV4 = [
  "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18",
  "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22", "198.41.128.0/17",
  "162.158.0.0/15", "104.16.0.0/13", "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22",
];

const IPV4_PARTS = 4;
const IPV4_BITS = 32;
const PART_SIZE = 256;

/** An IPv4 address as a number, or null when it is something else. */
function toNumber(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== IPV4_PARTS || !parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) < PART_SIZE)) return null;
  return parts.reduce((sum, part) => sum * PART_SIZE + Number(part), 0);
}

const RANGES = CLOUDFLARE_IPV4.map((range) => {
  const [base = "", bits = "32"] = range.split("/");
  const from = toNumber(base) ?? 0;
  return { from, to: from + 2 ** (IPV4_BITS - Number(bits)) - 1 };
});

export function isCloudflare(ip: string): boolean {
  const value = toNumber(ip);
  return value !== null && RANGES.some(({ from, to }) => value >= from && value <= to);
}

/** Cloudflare says XX when it does not know the country, and T1 for Tor. */
const NO_COUNTRY = new Set(["XX", "T1"]);

export function visitorOrigin(headers: Headers): { ip: string | null; country: string | null } {
  const ip = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
  const real = headers.get("cf-connecting-ip")?.trim();
  if (!ip || !real || !isCloudflare(ip)) return { ip, country: headers.get("x-vercel-ip-country") };
  const country = headers.get("cf-ipcountry");
  return { ip: real, country: country && !NO_COUNTRY.has(country) ? country : null };
}
