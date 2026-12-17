// Récupération polie (section 9) : User-Agent explicite, délai entre requêtes du même domaine.
const lastHit = new Map<string, number>();
export const MIN_DELAY_MS = 2500;

export function userAgent() {
  const contact = process.env.CONTACT_EMAIL ? `; contact: ${process.env.CONTACT_EMAIL}` : "";
  return `JobCongoBot/0.1 (veille personnelle, non commerciale${contact})`;
}

export async function politeFetchText(url: string): Promise<string> {
  const host = new URL(url).hostname;
  const wait = (lastHit.get(host) ?? 0) + MIN_DELAY_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastHit.set(host, Date.now());
  const res = await fetch(url, {
    headers: { "User-Agent": userAgent(), Accept: "text/html,application/xhtml+xml" },
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} sur ${url}`);
  return res.text();
}
