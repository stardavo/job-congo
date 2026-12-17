// Métiers prioritaires (section 6.5). Titre : +60, description : +20, plafonné à 100.
import { normalizeText, containsKeyword } from "./text";

export type JobFamily = "communication" | "it" | "project_coordination" | "other";

export const PRIORITY_KEYWORDS: Record<Exclude<JobFamily, "other">, string[]> = {
  communication: [
    "communication", "charge de communication", "chargee de communication", "community manager", "reseaux sociaux",
    "relations publiques", "presse", "medias", "media", "redacteur", "redactrice", "graphiste", "video", "montage video",
    "plaidoyer", "marketing digital", "communications officer", "content", "social media", "advocacy",
    "digital marketing",
  ],
  it: [
    "informatique", "informaticien", "developpeur", "developpeuse", "ingenieur logiciel", "administrateur systemes",
    "administrateur systeme", "administrateur reseaux", "administrateur reseau", "data analyst", "base de donnees",
    "cybersecurite", "support informatique", "devops", "erp", "software developer", "developer", "it officer",
    "system administrator", "cybersecurity", "helpdesk",
  ],
  project_coordination: [
    "chef de projet", "coordinateur", "coordinatrice", "coordonnateur", "coordonnatrice", "gestionnaire de projet",
    "gestionnaire de programme", "responsable de programme", "suivi-evaluation", "suivi evaluation", "s&e",
    "redevabilite", "project manager", "project coordinator", "program officer", "programme officer",
    "programme manager", "program manager", "meal", "mel", "monitoring and evaluation", "m&e",
  ],
};

export const PRIORITY_THRESHOLD = 60; // à calibrer sur des offres réelles

export function scorePriority(title: string, description?: string) {
  const t = normalizeText(title);
  const d = normalizeText(description);
  let best: JobFamily = "other";
  let bestScore = 0;
  for (const [family, words] of Object.entries(PRIORITY_KEYWORDS) as [Exclude<JobFamily, "other">, string[]][]) {
    let s = 0;
    if (words.some((w) => containsKeyword(t, w))) s += 60;
    if (d && words.some((w) => containsKeyword(d, w))) s += 20;
    s = Math.min(100, s);
    if (s > bestScore) [best, bestScore] = [family, s];
  }
  return { jobFamily: best, priorityScore: bestScore, isPriority: bestScore >= PRIORITY_THRESHOLD };
}
