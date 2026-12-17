import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseFeed, parseHtmlList } from "@/connectors/custom";
import { processOffer } from "@/pipeline/process";
import { parseLooseDate } from "@/lib/dates";
import { checkPublicHttpUrl } from "@/lib/url-safety";

const fx = (f: string) => readFileSync(join(__dirname, "fixtures/custom", f), "utf8");

describe("sources personnalisées", () => {
  it("lit un flux RSS (et ignore les entrées sans lien)", () => {
    const items = parseFeed(fx("feed.rss"), "https://exemple.org/feed");
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ title: "Chargé de communication – Brazzaville", publishedAt: "2026-12-09" });
    expect(items[0].description).toContain("Brazzaville");
  });

  it("le pipeline reconnaît Brazzaville dans le texte et exclut Kinshasa", () => {
    const [a, b] = parseFeed(fx("feed.rss"), "https://exemple.org/feed");
    expect(processOffer(a)).toMatchObject({ country: "CG", status: "new", isPriority: true });
    expect(processOffer(b)).toMatchObject({ country: "CD", status: "rejected" });
  });

  it("lit un flux Atom avec lien relatif", () => {
    const [e] = parseFeed(fx("feed.atom"), "https://ong.org/feed.xml");
    expect(e).toMatchObject({ url: "https://ong.org/jobs/7", publishedAt: "2026-12-01" });
    expect(processOffer(e, { defaultCategory: "NGO" })).toMatchObject({ category: "NGO", jobFamily: "project_coordination", country: "CG" });
  });

  it("lit une page HTML avec des sélecteurs", () => {
    const items = parseHtmlList(fx("list.html"), "https://site.cg/emplois", {
      itemSelector: "li.offre", titleSelector: "h3", dateSelector: "time", employerSelector: ".ent", locationSelector: ".lieu",
    }, "CG");
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ title: "Développeur web", url: "https://site.cg/emploi/101", city: "Pointe-Noire", publishedAt: "2026-12-10" });
    expect(processOffer(items[1]).category).toBe("PUBLIC_SECTOR");
  });

  it("sans sélecteur de bloc, ne renvoie rien", () => {
    expect(parseHtmlList(fx("list.html"), "https://site.cg/", {})).toEqual([]);
  });

  it("dates tolérantes", () => {
    expect(parseLooseDate("1er janvier 2027")).toBe("2027-01-01");
    expect(parseLooseDate("Publié le 05-01-2027")).toBe("2027-01-05");
    expect(parseLooseDate("n'importe quoi")).toBeUndefined();
  });

  it("refuse les adresses internes", () => {
    expect(checkPublicHttpUrl("http://localhost:3000")).not.toBeNull();
    expect(checkPublicHttpUrl("http://192.168.1.1/")).not.toBeNull();
    expect(checkPublicHttpUrl("ftp://site.cg")).not.toBeNull();
    expect(checkPublicHttpUrl("https://site.cg/emplois")).toBeNull();
  });
});
