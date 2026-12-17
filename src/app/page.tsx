import Link from "next/link";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { jobOffers, sources } from "@/db/schema";
import { CATEGORY_LABELS, CONTRACT_LABELS, formatDate, formatDateTime, JOB_FAMILY_LABELS } from "@/lib/labels";
import { Header } from "@/components/Header";
import { requireSession } from "@/lib/session";

export const maxDuration = 300;

type Tab = keyof typeof CATEGORY_LABELS | "TO_REVIEW";
const TABS: Tab[] = ["NGO", "PUBLIC_SECTOR", "OTHER", "OUTSIDE_CONGO", "TO_REVIEW"];
const TAB_LABEL = (t: Tab) => (t === "TO_REVIEW" ? "À vérifier" : CATEGORY_LABELS[t]);

export default async function Dashboard({ searchParams }: PageProps<"/">) {
  await requireSession();

  const sp = await searchParams;
  const tab = (TABS.includes(sp.tab as Tab) ? sp.tab : "OTHER") as Tab;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const prioOnly = sp.prio === "1";

  const visible = sql`${jobOffers.status} not in ('rejected', 'ignored', 'expired')`;
  const filters: SQL[] = [];
  if (tab === "TO_REVIEW") filters.push(eq(jobOffers.status, "to_review"));
  else filters.push(eq(jobOffers.category, tab), visible, sql`${jobOffers.status} <> 'to_review'`);
  if (prioOnly) filters.push(eq(jobOffers.isPriority, true));
  if (q) {
    const like = `%${q}%`;
    filters.push(or(ilike(jobOffers.title, like), ilike(jobOffers.employerName, like), ilike(jobOffers.city, like))!);
  }

  const [offers, counts, srcs] = await Promise.all([
    db()
      .select()
      .from(jobOffers)
      .where(and(...filters))
      .orderBy(desc(jobOffers.isPriority), sql`${jobOffers.deadline} asc nulls last`, desc(jobOffers.firstSeenAt))
      .limit(200),
    db()
      .select({
        category: jobOffers.category,
        toReview: sql<number>`count(*) filter (where ${jobOffers.status} = 'to_review')`.mapWith(Number),
        n: sql<number>`count(*) filter (where ${jobOffers.status} not in ('rejected','ignored','expired','to_review'))`.mapWith(Number),
      })
      .from(jobOffers)
      .groupBy(jobOffers.category),
    db().select().from(sources).orderBy(asc(sources.name)),
  ]);
  const countFor = (t: Tab) =>
    t === "TO_REVIEW" ? counts.reduce((a, c) => a + c.toReview, 0) : (counts.find((c) => c.category === t)?.n ?? 0);
  const broken = srcs.filter((s) => s.health === "broken");
  const href = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { tab, q: q || undefined, prio: prioOnly ? "1" : undefined, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    return `/?${p}`;
  };

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <Header current="offers" />

      {broken.length > 0 && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {broken.map((s) => (
            <p key={s.id}>
              ⚠️ Source en panne : <strong>{s.name}</strong> — {s.lastError}
            </p>
          ))}
        </div>
      )}

      <nav className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <Link
            key={t}
            href={href({ tab: t })}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${
              t === tab ? "bg-emerald-700 text-white" : "bg-white text-slate-700 shadow-sm hover:bg-slate-100"
            }`}
          >
            {TAB_LABEL(t)} <span className="opacity-70">({countFor(t)})</span>
          </Link>
        ))}
      </nav>

      <form className="mb-4 flex flex-wrap items-center gap-2" action="/">
        <input type="hidden" name="tab" value={tab} />
        <input
          name="q"
          defaultValue={q}
          placeholder="Rechercher (titre, employeur, ville)"
          className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <label className="flex items-center gap-1 text-sm text-slate-700">
          <input type="checkbox" name="prio" value="1" defaultChecked={prioOnly} /> Prioritaires seulement
        </label>
        <button className="rounded-md bg-slate-800 px-3 py-2 text-sm text-white">Filtrer</button>
      </form>

      {offers.length === 0 ? (
        <p className="rounded-lg bg-white p-6 text-center text-slate-500 shadow-sm">Aucune offre pour l&apos;instant.</p>
      ) : (
        <ul className="space-y-3">
          {offers.map((o) => (
            <li key={o.id} className="rounded-lg bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <a href={o.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-slate-900 hover:underline">
                  {o.title}
                </a>
                {o.isPriority && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                    ★ {JOB_FAMILY_LABELS[o.jobFamily]}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {[o.employerName, o.city, CONTRACT_LABELS[o.contractType]].filter(Boolean).join(" · ")}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {o.deadline && <>Date limite : <strong className="text-slate-700">{formatDate(o.deadline)}</strong> · </>}
                Vue le {formatDate(o.firstSeenAt)}
                {o.status === "modified" && " · modifiée"}
              </p>
            </li>
          ))}
        </ul>
      )}

      <footer className="mt-8 border-t pt-4 text-xs text-slate-500">
        {srcs.map((s) => (
          <p key={s.id}>
            {s.health === "ok" ? "🟢" : s.health === "broken" ? "🔴" : "⚪"} {s.name} — dernière collecte réussie :{" "}
            {formatDateTime(s.lastSuccessAt)}
          </p>
        ))}
      </footer>
    </div>
  );
}
