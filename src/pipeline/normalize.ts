import { createHash } from "node:crypto";
import type { RawOffer } from "@/connectors/types";
import { normalizeText } from "./text";

const TRACKING = /^(utm_|fbclid|gclid|mc_|ref$|source$)/i;

/** URL canonique : https, sans www, sans paramètres de suivi ni fragment, sans / final. */
export function canonicalUrl(raw: string): string {
  const u = new URL(raw);
  u.protocol = "https:";
  u.hostname = u.hostname.replace(/^www\./, "").toLowerCase();
  u.hash = "";
  for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k);
  u.searchParams.sort();
  let s = u.toString();
  if (s.endsWith("/") && u.pathname !== "/") s = s.slice(0, -1);
  return s;
}

export type ContractType = "CDI" | "CDD" | "temp" | "other" | "unknown";
export type OpportunityType =
  | "job" | "internship" | "consultancy" | "volunteer" | "expression_of_interest" | "tender" | "scholarship" | "other";

export function mapContract(text?: string): { contractType: ContractType; opportunityType: OpportunityType } {
  const t = normalizeText(text);
  if (!t) return { contractType: "unknown", opportunityType: "job" };
  if (/\bstage\b|internship/.test(t)) return { contractType: "other", opportunityType: "internship" };
  if (/consult|freelance|prestation/.test(t)) return { contractType: "other", opportunityType: "consultancy" };
  if (/volontar|benevol|volunteer/.test(t)) return { contractType: "other", opportunityType: "volunteer" };
  if (/\bcdi\b|duree indeterminee/.test(t)) return { contractType: "CDI", opportunityType: "job" };
  if (/\bcdd\b|duree determinee/.test(t)) return { contractType: "CDD", opportunityType: "job" };
  if (/interim|temporaire/.test(t)) return { contractType: "temp", opportunityType: "job" };
  return { contractType: "other", opportunityType: "job" };
}

/** Empreinte exacte (section 7, niveau 2) : titre + employeur + ville normalisés. */
export function identityHash(o: Pick<RawOffer, "title" | "employerName" | "city">): string {
  return createHash("sha256")
    .update([o.title, o.employerName, o.city].map(normalizeText).join("|"))
    .digest("hex");
}

/** Empreinte du contenu complet : détecte les modifications (et servira de clé de cache IA). */
export function contentHash(o: RawOffer): string {
  return createHash("sha256")
    .update(JSON.stringify([o.title, o.employerName, o.city, o.deadline, o.description ?? ""]))
    .digest("hex");
}
