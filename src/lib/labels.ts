// Libellés affichés (l'interface est en français, le code en anglais : H-03).
export const CATEGORY_LABELS = {
  NGO: "ONG",
  PUBLIC_SECTOR: "Fonction publique",
  OTHER: "Autres",
  OUTSIDE_CONGO: "Hors Congo",
} as const;

export const JOB_FAMILY_LABELS = {
  communication: "Communication",
  it: "Informatique",
  project_coordination: "Coordination de projet",
  other: "Autre",
} as const;

export const CONTRACT_LABELS = { CDI: "CDI", CDD: "CDD", temp: "Intérim", other: "Autre", unknown: "" } as const;

const TZ = "Africa/Brazzaville";
export function formatDate(iso: string | Date | null | undefined) {
  if (!iso) return "";
  const d = typeof iso === "string" ? new Date(iso + (iso.length === 10 ? "T12:00:00Z" : "")) : iso;
  return d.toLocaleDateString("fr-FR", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric" });
}
export function formatDateTime(d: Date | null | undefined) {
  if (!d) return "jamais";
  return d.toLocaleString("fr-FR", { timeZone: TZ, dateStyle: "short", timeStyle: "short" });
}
