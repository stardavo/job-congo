import { z } from "zod";

/** Contrat d'un connecteur (section 15, règle 3) : des RawOffer validées, sans dédoublonnage ni classement. */
export const RawOfferSchema = z.object({
  sourceRef: z.string().min(1),
  url: z.url(),
  title: z.string().min(2),
  employerName: z.string().optional(),
  city: z.string().optional(),
  countryHint: z.string().optional(),
  contractText: z.string().optional(),
  salaryText: z.string().optional(),
  sector: z.string().optional(),
  experienceRequired: z.string().optional(),
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  description: z.string().optional(),
  applicationMethod: z.string().optional(),
});
export type RawOffer = z.infer<typeof RawOfferSchema>;

export interface ConnectorContext {
  /** Récupère une page en respectant la politesse (délai, User-Agent). */
  fetchText(url: string): Promise<string>;
  /** Références déjà connues avec une description complète (pas besoin de recharger le détail). */
  knownCompleteRefs: Set<string>;
  /** Échéance au-delà de laquelle le connecteur doit s'arrêter (ms depuis epoch). */
  deadlineMs: number;
}

export interface Connector {
  slug: string;
  name: string;
  url: string;
  collectGroup: number;
  defaultCategory: "NGO" | "PUBLIC_SECTOR" | "OTHER" | "OUTSIDE_CONGO" | null;
  collect(ctx: ConnectorContext): Promise<RawOffer[]>;
}
