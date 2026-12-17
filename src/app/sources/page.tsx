import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { jobOffers, sources } from "@/db/schema";
import { Header } from "@/components/Header";
import { CATEGORY_LABELS, formatDateTime } from "@/lib/labels";
import { requireSession } from "@/lib/session";
import { deleteSource, toggleSource } from "./actions";
import { SourceForm } from "./SourceForm";

export const metadata = { title: "Sources — Job Congo" };
export const maxDuration = 300;

const KIND_LABEL: Record<string, string> = { connector: "Connecteur intégré", rss: "Flux RSS", html: "Page web" };

export default async function SourcesPage() {
  await requireSession();
  const rows = await db()
    .select({
      s: sources,
      offers: sql<number>`(select count(*) from ${jobOffers} where ${jobOffers.sourceId} = ${sources.id})`.mapWith(Number),
    })
    .from(sources)
    .orderBy(asc(sources.name));

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <Header current="sources" />
      <div className="space-y-6">
        <SourceForm />
        <section>
          <h2 className="mb-2 font-semibold">Sources suivies ({rows.length})</h2>
          <ul className="space-y-2">
            {rows.map(({ s, offers }) => {
              const custom = s.kind === "rss" || s.kind === "html";
              return (
                <li key={s.id} className="rounded-lg bg-white p-3 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {!s.enabled ? "⏸️" : s.health === "ok" ? "🟢" : s.health === "broken" ? "🔴" : "⚪"} {s.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {KIND_LABEL[s.kind] ?? s.kind} ·{" "}
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{s.url}</a>
                      </p>
                      <p className="text-xs text-slate-500">
                        {offers} offre(s) · dernière collecte réussie : {formatDateTime(s.lastSuccessAt)}
                        {s.defaultCategory && <> · rubrique : {CATEGORY_LABELS[s.defaultCategory]}</>}
                        {s.countryHint === "CG" && " · Congo uniquement"}
                      </p>
                      {s.health === "broken" && s.lastError && <p className="text-xs text-red-700">{s.lastError}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <form action={toggleSource}>
                        <input type="hidden" name="id" value={s.id} />
                        <button className="rounded-md border px-2 py-1 text-xs">{s.enabled ? "Désactiver" : "Réactiver"}</button>
                      </form>
                      {custom && (
                        <form action={deleteSource} className="flex items-center gap-1">
                          <input type="hidden" name="id" value={s.id} />
                          <label className="flex items-center gap-1 text-xs text-slate-500">
                            <input type="checkbox" name="confirm" required /> confirmer
                          </label>
                          <button className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-700">Supprimer</button>
                        </form>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            Avant d&apos;ajouter un site, vérifiez qu&apos;il autorise la collecte (fichier robots.txt, conditions d&apos;utilisation) : règle 9 du cadrage.
            Les réseaux sociaux (Facebook, LinkedIn, WhatsApp…) ne doivent pas être ajoutés ici.
          </p>
        </section>
      </div>
    </div>
  );
}
