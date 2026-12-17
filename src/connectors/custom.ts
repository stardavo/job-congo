// Lecteurs génériques des sources ajoutées depuis la page Sources (section 3.2) : flux RSS/Atom et pages HTML de liste.
import { createHash } from "node:crypto";
import * as cheerio from "cheerio";
import type { CustomSourceConfig, Source } from "@/db/schema";
import { parseLooseDate } from "@/lib/dates";
import { RawOfferSchema, type Connector, type RawOffer } from "./types";

const clean = (s: string | undefined | null) => (s ?? "").replace(/\s+/g, " ").trim() || undefined;
const refOf = (url: string) => createHash("sha256").update(url).digest("hex").slice(0, 32);

function absolute(href: string | undefined, base: string): string | undefined {
  if (!href) return undefined;
  try {
    const u = new URL(href, base);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

function htmlToText(html: string | undefined): string | undefined {
  if (!html) return undefined;
  const $ = cheerio.load(`<div>${html}</div>`);
  $("br").replaceWith("\n");
  $("p, li").append("\n");
  return clean($("div").first().text().replace(/\n\s*/g, "\n"))?.slice(0, 20_000);
}

function finalize(candidates: Partial<RawOffer>[], countryHint?: string | null): RawOffer[] {
  const out: RawOffer[] = [];
  const seen = new Set<string>();
  for (const c of candidates) {
    if (!c.url || seen.has(c.url)) continue;
    const parsed = RawOfferSchema.safeParse({ ...c, sourceRef: refOf(c.url), countryHint: countryHint ?? undefined });
    if (parsed.success) {
      seen.add(c.url);
      out.push(parsed.data);
    }
  }
  return out;
}

/** Flux RSS 2.0 ou Atom. */
export function parseFeed(xml: string, baseUrl: string, countryHint?: string | null): RawOffer[] {
  const $ = cheerio.load(xml, { xml: true });
  const items: Partial<RawOffer>[] = [];
  $("item").each((_, el) => {
    const it = $(el);
    items.push({
      title: clean(it.children("title").text()),
      url: absolute(clean(it.children("link").text()) ?? clean(it.children("guid").text()), baseUrl),
      publishedAt: parseLooseDate(clean(it.children("pubDate").text()) ?? clean(it.children("dc\\:date").text())),
      description: htmlToText(it.children("content\\:encoded").text() || it.children("description").text()),
    });
  });
  $("entry").each((_, el) => {
    const it = $(el);
    const link = it.children('link[rel="alternate"]').attr("href") ?? it.children("link").attr("href");
    items.push({
      title: clean(it.children("title").text()),
      url: absolute(link, baseUrl),
      publishedAt: parseLooseDate(clean(it.children("published").text()) ?? clean(it.children("updated").text())),
      description: htmlToText(it.children("content").text() || it.children("summary").text()),
    });
  });
  return finalize(items, countryHint);
}

/** Page HTML de liste, lue avec les sélecteurs CSS saisis par l'utilisateur. */
export function parseHtmlList(html: string, pageUrl: string, cfg: CustomSourceConfig, countryHint?: string | null): RawOffer[] {
  if (!cfg.itemSelector) return [];
  const $ = cheerio.load(html);
  const items: Partial<RawOffer>[] = [];
  $(cfg.itemSelector).each((_, el) => {
    const it = $(el);
    const pick = (sel?: string) => (sel ? clean(it.find(sel).first().text()) : undefined);
    const titleEl = cfg.titleSelector ? it.find(cfg.titleSelector).first() : it.find("a").first();
    const linkEl = cfg.linkSelector
      ? it.find(cfg.linkSelector).first()
      : titleEl.is("a") ? titleEl : titleEl.find("a").first().length ? titleEl.find("a").first() : it.find("a").first();
    items.push({
      title: clean(titleEl.text()),
      url: absolute(linkEl.attr("href") ?? (it.is("a") ? it.attr("href") : undefined), pageUrl),
      publishedAt: parseLooseDate(pick(cfg.dateSelector)),
      employerName: pick(cfg.employerSelector),
      city: pick(cfg.locationSelector),
    });
  });
  return finalize(items, countryHint);
}

/** Fabrique un connecteur à partir d'une ligne de la table sources. */
export function customConnector(source: Pick<Source, "slug" | "name" | "url" | "kind" | "config" | "countryHint" | "collectGroup" | "defaultCategory">): Connector {
  return {
    slug: source.slug,
    name: source.name,
    url: source.url,
    collectGroup: source.collectGroup,
    defaultCategory: source.defaultCategory,
    async collect(ctx) {
      const body = await ctx.fetchText(source.url);
      return source.kind === "rss"
        ? parseFeed(body, source.url, source.countryHint)
        : parseHtmlList(body, source.url, source.config ?? {}, source.countryHint);
    },
  };
}
