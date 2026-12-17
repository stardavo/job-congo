// Règle critique 2.3 : Congo-Brazzaville ≠ RDC. On valide le pays par la ville, pas par le mot « Congo ».
import { containsKeyword, normalizeText } from "./text";

export const CONGO_CITIES = [
  "brazzaville", "pointe-noire", "pointe noire", "dolisie", "nkayi", "ouesso", "owando", "oyo", "impfondo",
  "mossendjo", "madingou", "sibiti", "djambala", "ewo", "kinkala", "gamboma", "makoua", "mouyondzi",
  "loandjili", "boundji", "kelle", "mossaka", "betou", "pokola", "kintele", "tchiamba-nzassi", "loango",
];

export const DRC_CITIES = [
  "kinshasa", "lubumbashi", "goma", "kisangani", "mbuji-mayi", "mbujimayi", "kolwezi", "bukavu", "matadi",
  "kananga", "likasi", "tshikapa", "bunia", "uvira", "kalemie", "mbandaka", "kikwit", "boma", "butembo", "beni",
];

export type CountryVerdict = { country: "CG" | "CD" | null; status: "ok" | "excluded_drc" | "to_review" };

export function checkCountry(city: string | undefined, text: string | undefined, hint?: string): CountryVerdict {
  const c = normalizeText(city);
  const all = normalizeText(`${city ?? ""} ${text ?? ""}`);
  if (c && CONGO_CITIES.some((x) => c.includes(x))) return { country: "CG", status: "ok" };
  if (c && DRC_CITIES.some((x) => c.includes(x))) return { country: "CD", status: "excluded_drc" };
  if (/\brdc\b|republique democratique du congo|democratic republic of (the )?congo/.test(all))
    return { country: "CD", status: "excluded_drc" };
  // Pas de ville renseignée : on cherche une ville connue dans le texte (titre, description).
  if (!c) {
    const t = normalizeText(text);
    const drc = DRC_CITIES.some((x) => containsKeyword(t, x));
    const rc = CONGO_CITIES.some((x) => containsKeyword(t, x));
    if (rc && drc) return { country: null, status: "to_review" };
    if (drc) return { country: "CD", status: "excluded_drc" };
    if (rc) return { country: "CG", status: "ok" };
  }
  // Source nationale (ex. ACPE) : on fait confiance à l'indice, mais une ville inconnue reste à vérifier.
  if (hint === "CG" && !c) return { country: "CG", status: "ok" };
  if (hint === "CG") return { country: "CG", status: "to_review" };
  return { country: null, status: "to_review" };
}
