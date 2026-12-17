import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseAcpeDetail, parseAcpeList } from "@/connectors/acpe";
import { processOffer } from "@/pipeline/process";

const fx = (f: string) => readFileSync(join(__dirname, "fixtures/acpe", f), "utf8");

describe("connecteur ACPE", () => {
  const list = parseAcpeList(fx("list.html"));

  it("extrait des offres de la page de liste (jamais zéro)", () => {
    expect(list.length).toBeGreaterThan(0);
    expect(list.length).toBe(12);
  });

  it("lit les champs de la carte", () => {
    const o = list.find((x) => x.sourceRef === "4998")!;
    expect(o).toMatchObject({
      title: "DIRECTEUR COMMERCIAL (H/F)",
      employerName: "SUNU ASSURANCES IARD CONGO",
      city: "POINTE-NOIRE",
      contractText: "CDD",
      deadline: "2026-12-23",
      url: "https://www.acpe.cg/details-offre-emplois/4998",
    });
  });

  it("complète l'offre avec la page de détail", () => {
    const base = list.find((x) => x.sourceRef === "4998")!;
    const d = parseAcpeDetail(fx("detail-4998.html"), base);
    expect(d.publishedAt).toBe("2026-12-09");
    expect(d.deadline).toBe("2026-12-23");
    expect(d.sector).toContain("Assurance");
    expect(d.experienceRequired).toBe("Cadre");
    expect(d.description).toContain("Missions principales");
    expect(d.description!.length).toBeGreaterThan(500);
  });

  it("passe le pipeline : Congo validé, rubrique Autres, CDD", () => {
    const p = processOffer(list.find((x) => x.sourceRef === "4998")!);
    expect(p.country).toBe("CG");
    expect(p.category).toBe("OTHER");
    expect(p.contractType).toBe("CDD");
    expect(p.status).toBe("new");
    expect(p.canonicalUrl).toBe("https://acpe.cg/details-offre-emplois/4998");
  });
});
