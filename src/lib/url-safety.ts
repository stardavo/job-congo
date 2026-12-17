/** Refuse les adresses non web ou internes (localhost, réseaux privés) pour les sources ajoutées à la main. */
export function checkPublicHttpUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return "Adresse invalide.";
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return "L'adresse doit commencer par http:// ou https://.";
  const h = u.hostname.toLowerCase();
  if (
    h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || h === "[::1]" ||
    /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)
  ) {
    return "Les adresses internes ne sont pas autorisées.";
  }
  return null;
}
