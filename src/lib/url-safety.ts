// Protection contre les requêtes vers des adresses internes (SSRF) pour les sources ajoutées à la main.
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

const blocked = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3],
] as const) blocked.addSubnet(net, prefix, "ipv4");
for (const [net, prefix] of [
  ["::", 128], ["::1", 128], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8], ["64:ff9b::", 96],
] as const) blocked.addSubnet(net, prefix, "ipv6");

/** Vrai si l'adresse IP est interne, réservée ou locale (IPv4, IPv6 et IPv4 « déguisée » en IPv6). */
export function isPrivateIp(ip: string): boolean {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped) return isPrivateIp(mapped[1]);
  const v = isIP(ip);
  if (v === 4) return blocked.check(ip, "ipv4");
  if (v === 6) {
    // ::ffff:7f00:1 (forme hexadécimale d'une IPv4) : on reconvertit en IPv4.
    const hex = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(ip);
    if (hex) {
      const a = parseInt(hex[1], 16), b = parseInt(hex[2], 16);
      return isPrivateIp(`${a >> 8}.${a & 255}.${b >> 8}.${b & 255}`);
    }
    return blocked.check(ip, "ipv6");
  }
  return true; // pas une IP : on refuse par prudence
}

/** Contrôle rapide (sans réseau) : refuse les adresses non web ou visiblement internes. */
export function checkPublicHttpUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return "Adresse invalide.";
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return "L'adresse doit commencer par http:// ou https://.";
  if (u.username || u.password) return "L'adresse ne doit pas contenir d'identifiant ni de mot de passe.";
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal") || !h.includes(".") && !isIP(h)) {
    return "Les adresses internes ne sont pas autorisées.";
  }
  if (isIP(h) && isPrivateIp(h)) return "Les adresses internes ne sont pas autorisées.";
  return null;
}

/** Contrôle complet avant chaque requête : en plus du contrôle rapide, vérifie les IP réelles du nom de domaine. */
export async function assertPublicUrl(raw: string): Promise<void> {
  const error = checkPublicHttpUrl(raw);
  if (error) throw new Error(error);
  const host = new URL(raw).hostname.replace(/^\[|\]$/g, "");
  if (isIP(host)) return;
  let addresses: { address: string }[];
  try {
    addresses = await lookup(host, { all: true });
  } catch {
    throw new Error(`Nom de domaine introuvable : ${host}`);
  }
  if (addresses.length === 0 || addresses.some((a) => isPrivateIp(a.address))) {
    throw new Error("Les adresses internes ne sont pas autorisées.");
  }
}
