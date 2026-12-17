"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { collectionRuns, jobOffers, sources, type CustomSourceConfig } from "@/db/schema";
import { parseFeed, parseHtmlList } from "@/connectors/custom";
import type { RawOffer } from "@/connectors/types";
import { politeFetchText } from "@/lib/http";
import { requireSession } from "@/lib/session";
import { checkPublicHttpUrl } from "@/lib/url-safety";
import { processOffer } from "@/pipeline/process";

export type SourceFormState = {
  message?: string;
  error?: string;
  preview?: { title: string; url: string; employer?: string; city?: string; date?: string; status: string }[];
  found?: number;
  saved?: boolean;
};

const opt = z.string().trim().max(300).optional().transform((v) => v || undefined);
const FormSchema = z.object({
  name: z.string().trim().min(2, "Donnez un nom à la source.").max(120),
  url: z.string().trim().min(8, "Indiquez l'adresse."),
  kind: z.enum(["rss", "html"]),
  defaultCategory: z.enum(["", "NGO", "PUBLIC_SECTOR", "OTHER", "OUTSIDE_CONGO"]).transform((v) => v || null),
  congoOnly: z.string().optional().transform((v) => v === "on"),
  itemSelector: opt,
  titleSelector: opt,
  linkSelector: opt,
  dateSelector: opt,
  employerSelector: opt,
  locationSelector: opt,
});

async function readSource(input: z.infer<typeof FormSchema>): Promise<{ offers: RawOffer[]; body: string }> {
  const body = await politeFetchText(input.url);
  const hint = input.congoOnly ? "CG" : null;
  const offers = input.kind === "rss" ? parseFeed(body, input.url, hint) : parseHtmlList(body, input.url, configOf(input), hint);
  return { offers, body };
}

/** Quand rien n'est trouvé : dit en clair ce que le site a renvoyé, pour aider à corriger. */
function describeEmptyResult(kind: "rss" | "html", body: string): string {
  const head = body.slice(0, 2000);
  const isFeed = /<(rss|feed)[\s>]/i.test(head);
  const isHtml = /<html[\s>]|<!doctype html/i.test(head);
  const title = head.match(/<title[^>]*>([^<]{1,120})/i)?.[1]?.replace(/\s+/g, " ").trim();
  const seen = title ? ` (titre de la page reçue : « ${title} »)` : "";
  if (kind === "rss" && isHtml)
    return `Le site a renvoyé une page web, pas un flux RSS${seen}. Vérifiez l'adresse du flux ; si le titre parle de vérification ou d'accès refusé, le site bloque les robots.`;
  if (kind === "rss" && isFeed) return "Le flux a bien été lu mais il ne contient aucune offre pour le moment.";
  if (kind === "html" && isFeed) return "Cette adresse est un flux RSS : choisissez le type « Flux RSS / Atom ».";
  if (kind === "html") return `Aucune offre trouvée : vérifiez les sélecteurs${seen}.`;
  return `Aucune offre trouvée : la réponse du site n'est ni un flux RSS ni une page web (${body.length} caractères reçus).`;
}

const configOf = (i: z.infer<typeof FormSchema>): CustomSourceConfig => ({
  itemSelector: i.itemSelector,
  titleSelector: i.titleSelector,
  linkSelector: i.linkSelector,
  dateSelector: i.dateSelector,
  employerSelector: i.employerSelector,
  locationSelector: i.locationSelector,
});

const STATUS_LABEL: Record<string, string> = { new: "OK", to_review: "À vérifier (pays ou rubrique)", rejected: "Exclue (RDC)" };

/** Bouton « Tester » (aperçu, rien n'est enregistré) et bouton « Enregistrer ». */
export async function testOrSaveSource(_prev: SourceFormState, formData: FormData): Promise<SourceFormState> {
  await requireSession();
  const parsed = FormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Formulaire incomplet." };
  const input = parsed.data;
  const urlError = checkPublicHttpUrl(input.url);
  if (urlError) return { error: urlError };
  if (input.kind === "html" && !input.itemSelector)
    return { error: "Pour une page web, indiquez au moins le sélecteur d'une offre (ex. .job-card, article, li)." };

  let offers: RawOffer[];
  let body: string;
  try {
    ({ offers, body } = await readSource(input));
  } catch (e) {
    return { error: `Impossible de lire la source : ${e instanceof Error ? e.message : String(e)}` };
  }
  const preview = offers.slice(0, 10).map((o) => {
    const p = processOffer(o, { defaultCategory: input.defaultCategory });
    return { title: o.title, url: o.url, employer: o.employerName, city: o.city, date: o.publishedAt, status: STATUS_LABEL[p.status] ?? p.status };
  });
  if (formData.get("intent") !== "save") {
    return {
      found: offers.length,
      preview,
      message: offers.length
        ? `${offers.length} offre(s) trouvée(s). Vérifiez l'aperçu, puis enregistrez.`
        : describeEmptyResult(input.kind, body),
    };
  }
  if (offers.length === 0) return { error: `${describeEmptyResult(input.kind, body)} La source n'a pas été enregistrée.` };

  await db().insert(sources).values({
    slug: `custom-${randomUUID().slice(0, 8)}`,
    name: input.name,
    url: input.url,
    kind: input.kind,
    config: input.kind === "html" ? configOf(input) : null,
    countryHint: input.congoOnly ? "CG" : null,
    defaultCategory: input.defaultCategory,
    collectGroup: 2,
  });
  revalidatePath("/sources");
  return { saved: true, message: `Source « ${input.name} » enregistrée. Elle sera collectée chaque jour (ou via « Collecter maintenant »).` };
}

export async function toggleSource(formData: FormData) {
  await requireSession();
  const id = String(formData.get("id"));
  const [s] = await db().select().from(sources).where(eq(sources.id, id));
  if (s) await db().update(sources).set({ enabled: !s.enabled }).where(eq(sources.id, id));
  revalidatePath("/sources");
}

/** Supprime une source personnalisée et ses offres (les sources codées, comme l'ACPE, se désactivent seulement). */
export async function deleteSource(formData: FormData) {
  await requireSession();
  const id = String(formData.get("id"));
  if (formData.get("confirm") !== "on") return;
  const [s] = await db().select().from(sources).where(and(eq(sources.id, id), inArray(sources.kind, ["rss", "html"])));
  if (!s) return;
  await db().delete(jobOffers).where(eq(jobOffers.sourceId, id));
  await db().delete(collectionRuns).where(eq(collectionRuns.sourceId, id));
  await db().delete(sources).where(eq(sources.id, id));
  revalidatePath("/sources");
  revalidatePath("/");
}
