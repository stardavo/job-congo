import { describe, expect, it } from "vitest";
import { checkCountry } from "@/pipeline/country";
import { classifyCategory } from "@/pipeline/category";
import { scorePriority } from "@/pipeline/priority";
import { canonicalUrl, mapContract } from "@/pipeline/normalize";
import { frDateToIso } from "@/lib/dates";
import { createSessionToken, hashPassword, isValidSessionToken, verifyPassword } from "@/lib/auth";

describe("pays (règle critique RC ≠ RDC)", () => {
  it("accepte les villes du Congo-Brazzaville", () => {
    expect(checkCountry("Pointe-Noire", "")).toEqual({ country: "CG", status: "ok" });
    expect(checkCountry("OUESSO", "")).toEqual({ country: "CG", status: "ok" });
  });
  it("exclut les villes de RDC, même si la source dit « Congo »", () => {
    expect(checkCountry("Kinshasa", "Congo", "CG").status).toBe("excluded_drc");
    expect(checkCountry(undefined, "Poste basé en RDC").status).toBe("excluded_drc");
  });
  it("met en quarantaine les cas ambigus", () => {
    expect(checkCountry(undefined, "Congo").status).toBe("to_review");
    expect(checkCountry("Ville inconnue", "", "CG").status).toBe("to_review");
  });
});

describe("rubriques", () => {
  it("ONG, fonction publique, autres", () => {
    expect(classifyCategory("UNICEF Congo", "Chargé de programme", false).category).toBe("NGO");
    expect(classifyCategory("Ambassade de France", "Assistant", false).category).toBe("NGO");
    expect(classifyCategory("Ministère de la Santé", "Médecin", false).category).toBe("PUBLIC_SECTOR");
    expect(classifyCategory("SUNU ASSURANCES", "Directeur commercial", false).category).toBe("OTHER");
    expect(classifyCategory(undefined, "Comptable", false)).toEqual({ category: "OTHER", toReview: true });
  });
});

describe("métiers prioritaires", () => {
  it("titre = 60, titre + description = 80", () => {
    expect(scorePriority("Chargé de communication")).toMatchObject({ jobFamily: "communication", priorityScore: 60, isPriority: true });
    expect(scorePriority("Coordinateur de projet", "suivi-évaluation des activités").priorityScore).toBe(80);
    expect(scorePriority("Développeur web").jobFamily).toBe("it");
  });
  it("description seule : pas prioritaire", () => {
    expect(scorePriority("Comptable", "en lien avec le service communication")).toMatchObject({ priorityScore: 20, isPriority: false });
  });
  it("ne confond pas un mot dans un autre", () => {
    expect(scorePriority("Responsable melange béton").priorityScore).toBe(0);
  });
});

describe("normalisation", () => {
  it("URL canonique", () => {
    expect(canonicalUrl("http://www.Example.cg/offre/12/?utm_source=fb#top")).toBe("https://example.cg/offre/12");
  });
  it("contrats", () => {
    expect(mapContract("Contrat à durée déterminée").contractType).toBe("CDD");
    expect(mapContract("Stage").opportunityType).toBe("internship");
  });
  it("dates", () => {
    expect(frDateToIso("23-12-2026")).toBe("2026-12-23");
    expect(frDateToIso("31/02/2026")).toBeUndefined();
  });
});

describe("authentification", () => {
  process.env.SESSION_SECRET = "x".repeat(40);
  it("mot de passe", () => {
    const h = hashPassword("un-mot-de-passe-solide");
    expect(verifyPassword("un-mot-de-passe-solide", h)).toBe(true);
    expect(verifyPassword("mauvais", h)).toBe(false);
  });
  it("session signée et expirante", () => {
    const t = createSessionToken();
    expect(isValidSessionToken(t)).toBe(true);
    expect(isValidSessionToken(t.replace(/.$/, "A") + "B")).toBe(false);
    expect(isValidSessionToken(t, Date.now() + 31 * 86_400_000)).toBe(false);
  });
});
