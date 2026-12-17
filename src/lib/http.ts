// Récupération polie (section 9) : User-Agent explicite, délai entre requêtes du même domaine.
// Sécurité : chaque adresse (et chaque redirection) est vérifiée avant d'être appelée, et la taille des pages est limitée.
import { assertPublicUrl } from "./url-safety";

const lastHit = new Map<string, number>();
export const MIN_DELAY_MS = 2500;
export const MAX_REDIRECTS = 5;
// Accepte aussi les flux RSS/Atom : certains sites (ex. ReliefWeb) refusent ou détournent une demande « HTML seulement ».
export const ACCEPT = "text/html,application/xhtml+xml,application/rss+xml,application/atom+xml,application/xml;q=0.9,*/*;q=0.8";
export const MAX_BYTES = 5 * 1024 * 1024; // 5 Mo : largement assez pour une page de liste d'offres

export function userAgent() {
  const contact = process.env.CONTACT_EMAIL ? `; contact: ${process.env.CONTACT_EMAIL}` : "";
  return `JobCongoBot/0.1 (veille personnelle, non commerciale${contact})`;
}

async function readLimited(res: Response, url: string): Promise<string> {
  const declared = Number(res.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) throw new Error(`Page trop volumineuse sur ${url}`);
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new Error(`Page trop volumineuse sur ${url}`);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function politeFetchText(url: string): Promise<string> {
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicUrl(current);
    const host = new URL(current).hostname;
    const wait = (lastHit.get(host) ?? 0) + MIN_DELAY_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastHit.set(host, Date.now());
    const res = await fetch(current, {
      headers: { "User-Agent": userAgent(), Accept: ACCEPT },
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
      redirect: "manual", // on suit les redirections nous-mêmes pour vérifier chaque adresse
    });
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      await res.body?.cancel();
      if (!location) throw new Error(`Redirection sans adresse sur ${current}`);
      current = new URL(location, current).toString();
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status} sur ${current}`);
    return readLimited(res, current);
  }
  throw new Error(`Trop de redirections depuis ${url}`);
}
