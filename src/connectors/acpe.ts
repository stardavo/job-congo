// Connecteur ACPE (Agence congolaise pour l'emploi). Fiche : docs/sources/acpe.md
import * as cheerio from "cheerio";
import { frDateToIso } from "@/lib/dates";
import { RawOfferSchema, type Connector, type ConnectorContext, type RawOffer } from "./types";

const BASE = "https://www.acpe.cg";
export const ACPE_LIST_PAGES = 3; // ~12 offres par page, triées de la plus récente à la plus ancienne
export const ACPE_MAX_DETAILS_PER_RUN = 40;

const clean = (s: string | undefined | null) => (s ?? "").replace(/\s+/g, " ").trim() || undefined;

/** Analyse une page de liste : renvoie les offres avec les champs visibles sur la carte. */
export function parseAcpeList(html: string): RawOffer[] {
  const $ = cheerio.load(html);
  const out: RawOffer[] = [];
  $(".job-card").each((_, el) => {
    const card = $(el);
    const href = card.find('a[href*="/details-offre-emplois/"]').attr("href");
    const ref = href?.match(/details-offre-emplois\/(\d+)/)?.[1];
    const title = clean(card.find("h4 a").first().text());
    if (!href || !ref || !title) return;
    const tags = card.find("li.job-cats").map((_, li) => clean($(li).text())).get();
    const candidate = {
      sourceRef: ref,
      url: `${BASE}/details-offre-emplois/${ref}`,
      title,
      employerName: clean(card.find(".company-info h5").text()),
      city: clean(card.find(".company-info small").text()) ?? tags[0],
      countryHint: "CG",
      contractText: tags[1],
      salaryText: tags[2],
      deadline: frDateToIso(clean(card.find(".job-price").text())),
    };
    const parsed = RawOfferSchema.safeParse(candidate);
    if (parsed.success) out.push(parsed.data);
  });
  return out;
}

/** Analyse une page de détail et complète l'offre issue de la liste. */
export function parseAcpeDetail(html: string, base: RawOffer): RawOffer {
  const $ = cheerio.load(html);
  const info: Record<string, string> = {};
  $(".list-group-item").each((_, li) => {
    const label = clean($(li).find(".text-muted").first().text());
    const value = clean($(li).find("strong").first().text());
    if (label && value) info[label.toLowerCase()] = value;
  });
  const descHtml = $(".offre-consultation__main .card-body").first();
  const description = clean(
    descHtml
      .find("p, li")
      .map((_, n) => $(n).text())
      .get()
      .join("\n")
      .replace(/[ \t]+/g, " "),
  );
  const merged = {
    ...base,
    title: clean($("h1.h2").first().text()) ?? base.title,
    contractText: info["type de contrat"] ?? base.contractText,
    salaryText: info["salaire"] ?? base.salaryText,
    experienceRequired: info["expérience"],
    sector: info["secteur"],
    city: info["ville"] ?? base.city,
    publishedAt: frDateToIso(info["publiée le"]),
    deadline: frDateToIso(info["date limite"]) ?? base.deadline,
    description,
    applicationMethod: description?.match(/Comment postuler \?\s*\n?(.*)/i)?.[1]?.trim(),
  };
  const parsed = RawOfferSchema.safeParse(merged);
  return parsed.success ? parsed.data : base;
}

export const acpeConnector: Connector = {
  slug: "acpe",
  name: "ACPE — Agence congolaise pour l'emploi",
  url: `${BASE}/offres-emplois`,
  collectGroup: 1,
  defaultCategory: null, // les rubriques sont décidées par l'employeur (pipeline)
  async collect(ctx: ConnectorContext) {
    const byRef = new Map<string, RawOffer>();
    for (let page = 1; page <= ACPE_LIST_PAGES; page++) {
      if (Date.now() > ctx.deadlineMs) break;
      const html = await ctx.fetchText(`${BASE}/offres-emplois?page=${page}`);
      for (const o of parseAcpeList(html)) byRef.set(o.sourceRef, o);
    }
    let details = 0;
    for (const [ref, offer] of byRef) {
      if (ctx.knownCompleteRefs.has(ref)) continue;
      if (details >= ACPE_MAX_DETAILS_PER_RUN || Date.now() > ctx.deadlineMs) break;
      try {
        byRef.set(ref, parseAcpeDetail(await ctx.fetchText(offer.url), offer));
      } catch {
        // le détail sera retenté au prochain passage ; l'offre de la liste reste enregistrée
      }
      details++;
    }
    return [...byRef.values()];
  },
};
