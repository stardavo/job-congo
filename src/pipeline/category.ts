// Rubriques (section 6.4), version « règles » de la V1. L'IA n'interviendra qu'en phase 3.
import { normalizeText, containsKeyword } from "./text";

export type Category = "NGO" | "PUBLIC_SECTOR" | "OTHER" | "OUTSIDE_CONGO";

const NGO_PATTERNS = [
  "pnud", "undp", "unicef", "pam", "wfp", "fao", "oms", "who", "hcr", "unhcr", "oim", "iom", "unfpa", "onu",
  "nations unies", "united nations", "unesco", "onusida", "unaids", "banque mondiale", "world bank", "crs",
  "acted", "msf", "medecins sans frontieres", "croix-rouge", "croix rouge", "red cross", "cicr", "icrc",
  "care", "plan international", "save the children", "world vision", "oxfam", "wcs", "wwf", "ambassade",
  "embassy", "delegation de l union europeenne", "union europeenne", "afd", "agence francaise de developpement",
  "giz", "usaid", "jica", "bad", "banque africaine de developpement", "ong", "ngo", "fondation", "foundation",
  "association", "caritas", "expertise france", "enabel", "ceeac", "cemac",
];

const PUBLIC_PATTERNS = [
  "ministere", "ministry", "fonction publique", "concours", "prefecture", "mairie", "conseil departemental",
  "conseil municipal", "universite marien ngouabi", "universite denis sassou nguesso", "chu", "hopital general",
  "hopital de base", "acpe", "agence congolaise pour l emploi", "direction generale", "presidence",
  "primature", "assemblee nationale", "senat", "tresor public", "douanes", "impots",
];

export function classifyCategory(employer: string | undefined, title: string, outsideCongo: boolean) {
  if (outsideCongo) return { category: "OUTSIDE_CONGO" as Category, toReview: false };
  const e = normalizeText(employer);
  const t = normalizeText(title);
  if (e && NGO_PATTERNS.some((p) => containsKeyword(e, p))) return { category: "NGO" as Category, toReview: false };
  if ((e && PUBLIC_PATTERNS.some((p) => containsKeyword(e, p))) || containsKeyword(t, "concours"))
    return { category: "PUBLIC_SECTOR" as Category, toReview: false };
  return { category: "OTHER" as Category, toReview: !e };
}
