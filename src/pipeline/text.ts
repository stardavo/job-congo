/** Minuscules, sans accents, espaces normalisés : pour comparer et chercher des mots-clés. */
export function normalizeText(s: string | undefined | null): string {
  return (s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Vrai si `keyword` apparaît comme mot ou expression entière dans `text` (déjà normalisé). */
export function containsKeyword(text: string, keyword: string): boolean {
  const k = normalizeText(keyword).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${k}([^a-z0-9]|$)`).test(text);
}
