// Orchestration d'une collecte : connecteur → pipeline → base. Idempotent : relancer ne crée pas de doublons.
import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { collectionRuns, jobOffers, sources, type Source } from "@/db/schema";
import { connectors } from "@/connectors";
import { customConnector } from "@/connectors/custom";
import type { Connector } from "@/connectors/types";
import { politeFetchText } from "@/lib/http";
import { processOffer } from "./process";

export const RUN_BUDGET_MS = 240_000; // marge sous la limite de 300 s de Vercel

async function ensureSource(c: Connector) {
  const [row] = await db()
    .insert(sources)
    .values({ slug: c.slug, name: c.name, url: c.url, kind: "connector", collectGroup: c.collectGroup, defaultCategory: c.defaultCategory })
    .onConflictDoUpdate({ target: sources.slug, set: { name: c.name, url: c.url, collectGroup: c.collectGroup } })
    .returning();
  return row;
}

/** Collecte une source (connecteur codé ou source personnalisée) et enregistre le résultat. */
export async function collectSource(c: Connector, deadlineMs: number, existingSource?: Source) {
  const source = existingSource ?? (await ensureSource(c));
  if (!source.enabled) return { source: c.slug, skipped: true };
  const [run] = await db().insert(collectionRuns).values({ sourceId: source.id }).returning();
  try {
    const complete = await db()
      .select({ ref: jobOffers.sourceRef })
      .from(jobOffers)
      .where(and(eq(jobOffers.sourceId, source.id), isNotNull(jobOffers.description)));
    const raw = await c.collect({
      fetchText: politeFetchText,
      knownCompleteRefs: new Set(complete.map((r) => r.ref)),
      deadlineMs,
    });
    if (raw.length === 0) throw new Error("0 offre extraite : format du site probablement modifié");

    const rows = raw.map((o) => ({ ...processOffer(o, { defaultCategory: source.defaultCategory }), sourceId: source.id }));
    const existing = await db()
      .select({ ref: jobOffers.sourceRef, hash: jobOffers.contentHash, status: jobOffers.status })
      .from(jobOffers)
      .where(and(eq(jobOffers.sourceId, source.id), inArray(jobOffers.sourceRef, rows.map((r) => r.sourceRef))));
    const known = new Map(existing.map((e) => [e.ref, e]));
    let inserted = 0;
    let updated = 0;
    for (const r of rows) {
      const prev = known.get(r.sourceRef);
      const { description, status: initialStatus, ...rest } = r;
      // Statut : fixé à l'insertion ; ensuite seule une modification réelle du contenu le fait évoluer.
      let status = prev?.status ?? initialStatus;
      if (!prev) inserted++;
      else if (description && prev.hash !== r.contentHash) {
        updated++;
        if (!["new", "ignored", "suspicious", "rejected"].includes(prev.status)) status = "modified";
      }
      await db()
        .insert(jobOffers)
        .values(r)
        .onConflictDoUpdate({
          target: [jobOffers.sourceId, jobOffers.sourceRef],
          // Offre complète (détail lu) : tout est mis à jour. Offre vue seulement dans la liste :
          // on ne touche qu'aux champs de la liste, pour ne jamais effacer ce que le détail avait apporté.
          set: description
            ? { ...rest, description, status, lastSeenAt: new Date() }
            : {
                title: r.title,
                employerName: r.employerName,
                city: r.city,
                deadline: r.deadline ?? sql`${jobOffers.deadline}`,
                salaryText: r.salaryText ?? sql`${jobOffers.salaryText}`,
                status,
                lastSeenAt: new Date(),
              },
        });
    }
    await db().update(collectionRuns)
      .set({ finishedAt: new Date(), found: raw.length, inserted, updated })
      .where(eq(collectionRuns.id, run.id));
    await db().update(sources)
      .set({ health: "ok", lastSuccessAt: new Date(), lastError: null })
      .where(eq(sources.id, source.id));
    return { source: c.slug, found: raw.length, inserted, updated };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await db().update(collectionRuns).set({ finishedAt: new Date(), error: message }).where(eq(collectionRuns.id, run.id));
    await db().update(sources).set({ health: "broken", lastError: message }).where(eq(sources.id, source.id));
    return { source: c.slug, error: message };
  }
}

export async function collectGroup(group: number, deadlineMs = Date.now() + RUN_BUDGET_MS) {
  const results = [];
  for (const c of connectors.filter((c) => c.collectGroup === group)) {
    if (Date.now() > deadlineMs) break;
    results.push(await collectSource(c, deadlineMs));
  }
  // Sources ajoutées depuis la page Sources (RSS, pages de liste).
  const custom = await db()
    .select()
    .from(sources)
    .where(and(eq(sources.collectGroup, group), eq(sources.enabled, true), inArray(sources.kind, ["rss", "html"])));
  for (const s of custom) {
    if (Date.now() > deadlineMs) break;
    results.push(await collectSource(customConnector(s), deadlineMs, s));
  }
  return results;
}

/** Toutes les sources, avec un budget de temps commun (bouton « Collecter maintenant »). */
export async function collectAll() {
  const deadlineMs = Date.now() + RUN_BUDGET_MS;
  return [...(await collectGroup(1, deadlineMs)), ...(await collectGroup(2, deadlineMs))];
}
