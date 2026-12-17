"use client";
import { useActionState, useState } from "react";
import { testOrSaveSource, type SourceFormState } from "./actions";

const input = "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm";
const label = "block text-sm text-slate-700";

export function SourceForm() {
  const [state, action, pending] = useActionState<SourceFormState, FormData>(testOrSaveSource, {});
  const [kind, setKind] = useState<"rss" | "html">("rss");
  return (
    <form action={action} className="space-y-3 rounded-lg bg-white p-4 shadow-sm">
      <h2 className="font-semibold">Ajouter une source</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>
          Nom
          <input name="name" required placeholder="ex. Offres du PNUD Congo" className={input} />
        </label>
        <label className={label}>
          Type
          <select name="kind" value={kind} onChange={(e) => setKind(e.target.value as "rss" | "html")} className={input}>
            <option value="rss">Flux RSS / Atom (recommandé)</option>
            <option value="html">Page web de liste</option>
          </select>
        </label>
        <label className={`${label} sm:col-span-2`}>
          Adresse {kind === "rss" ? "du flux" : "de la page qui liste les offres"}
          <input name="url" type="url" required placeholder="https://…" className={input} />
        </label>
        <label className={label}>
          Rubrique par défaut
          <select name="defaultCategory" className={input} defaultValue="">
            <option value="">Automatique (selon l&apos;employeur)</option>
            <option value="NGO">ONG</option>
            <option value="PUBLIC_SECTOR">Fonction publique</option>
            <option value="OTHER">Autres</option>
            <option value="OUTSIDE_CONGO">Hors Congo</option>
          </select>
        </label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
          <input type="checkbox" name="congoOnly" /> Cette source ne publie que des offres au Congo-Brazzaville
        </label>
      </div>

      {kind === "html" && (
        <fieldset className="space-y-3 rounded-md border border-slate-200 p-3">
          <legend className="px-1 text-sm font-medium text-slate-700">Repérage des offres (sélecteurs CSS)</legend>
          <p className="text-xs text-slate-500">
            Astuce : dans Chrome, clic droit sur une offre → <em>Inspecter</em>, et repérez la classe du bloc qui contient
            chaque offre (ex. <code>.job-card</code>, <code>article</code>, <code>ul.offres li</code>). Seul le premier champ est
            obligatoire ; testez, puis affinez.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>Bloc d&apos;une offre *<input name="itemSelector" placeholder=".job-card" className={input} /></label>
            <label className={label}>Titre<input name="titleSelector" placeholder="h3 (sinon : premier lien)" className={input} /></label>
            <label className={label}>Lien<input name="linkSelector" placeholder="a (sinon : lien du titre)" className={input} /></label>
            <label className={label}>Date<input name="dateSelector" placeholder=".date" className={input} /></label>
            <label className={label}>Employeur<input name="employerSelector" placeholder=".company" className={input} /></label>
            <label className={label}>Ville<input name="locationSelector" placeholder=".location" className={input} /></label>
          </div>
        </fieldset>
      )}

      <div className="flex flex-wrap gap-2">
        <button name="intent" value="test" disabled={pending} className="rounded-md bg-slate-800 px-3 py-2 text-sm text-white disabled:opacity-50">
          {pending ? "Lecture en cours…" : "Tester"}
        </button>
        <button name="intent" value="save" disabled={pending} className="rounded-md bg-emerald-700 px-3 py-2 text-sm text-white disabled:opacity-50">
          Enregistrer
        </button>
      </div>

      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      {state.message && <p className={`text-sm ${state.saved ? "text-emerald-700" : "text-slate-700"}`}>{state.message}</p>}
      {state.preview && state.preview.length > 0 && (
        <ul className="divide-y rounded-md border text-sm">
          {state.preview.map((p) => (
            <li key={p.url} className="p-2">
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">{p.title}</a>
              <p className="text-xs text-slate-500">
                {[p.employer, p.city, p.date].filter(Boolean).join(" · ") || "—"} · {p.status}
              </p>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
