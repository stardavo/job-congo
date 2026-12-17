import type { RawOffer } from "@/connectors/types";
import { checkCountry } from "./country";
import { classifyCategory, type Category } from "./category";
import { canonicalUrl, contentHash, mapContract } from "./normalize";
import { scorePriority } from "./priority";

/** Transforme une RawOffer en ligne prête pour la table job_offers (sans source_id). */
export function processOffer(o: RawOffer, opts: { defaultCategory?: Category | null } = {}) {
  const country = checkCountry(o.city, `${o.title} ${o.description ?? ""}`, o.countryHint);
  const rule = classifyCategory(o.employerName, o.title, false);
  // La rubrique par défaut de la source s'applique quand les règles n'ont rien reconnu.
  const useDefault = rule.category === "OTHER" && !!opts.defaultCategory;
  const category = useDefault ? opts.defaultCategory! : rule.category;
  // Employeur inconnu : rubrique « Autres » à vérifier (6.4, point 5). Simple drapeau, pas de quarantaine :
  // seule une incertitude sur le pays met l'offre dans « À vérifier » (2.3).
  const categoryToReview = useDefault ? false : rule.toReview;
  const { contractType, opportunityType } = mapContract(o.contractText);
  const prio = scorePriority(o.title, o.description);
  const status =
    country.status === "excluded_drc" ? ("rejected" as const)
    : country.status === "to_review" ? ("to_review" as const)
    : ("new" as const);
  return {
    sourceRef: o.sourceRef,
    url: o.url,
    canonicalUrl: canonicalUrl(o.url),
    title: o.title,
    employerName: o.employerName ?? null,
    description: o.description ?? null,
    country: country.country,
    city: o.city ?? null,
    category,
    opportunityType,
    contractType,
    sector: o.sector ?? null,
    jobFamily: prio.jobFamily,
    isPriority: prio.isPriority,
    priorityScore: prio.priorityScore,
    experienceRequired: o.experienceRequired ?? null,
    salaryText: o.salaryText ?? null,
    publishedAt: o.publishedAt ?? null,
    deadline: o.deadline ?? null,
    applicationMethod: o.applicationMethod ?? null,
    language: "fr",
    contentHash: contentHash(o),
    status,
    raw: { ...o, categoryToReview },
  };
}
export type ProcessedOffer = ReturnType<typeof processOffer>;
