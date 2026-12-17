// Test d'intégration : collecte complète sur une base Postgres en mémoire (PGlite), à partir des fixtures.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import * as schema from "@/db/schema";

const client = new PGlite();
const testDb = drizzle(client, { schema });
vi.mock("@/db", () => ({ db: () => testDb }));

const fx = (f: string) => readFileSync(join(__dirname, "fixtures/acpe", f), "utf8");
vi.mock("@/lib/http", () => ({
  politeFetchText: async (url: string) => {
    if (url.includes("offres-emplois?page=1")) return fx("list.html");
    if (url.includes("offres-emplois?page=")) return "<html></html>";
    if (url.endsWith("/4998")) return fx("detail-4998.html");
    if (url === "https://exemple.org/feed") return readFileSync(join(__dirname, "fixtures/custom/feed.rss"), "utf8");
    throw new Error("détail indisponible dans les fixtures");
  },
}));

const { collectGroup } = await import("@/pipeline/collect");

beforeAll(async () => {
  for (const f of ["0000_init.sql", "0001_custom_sources.sql"]) {
    const sqlText = readFileSync(join(__dirname, "../drizzle", f), "utf8");
    for (const stmt of sqlText.split("--> statement-breakpoint")) await client.exec(stmt);
  }
});

describe("collecte ACPE de bout en bout", () => {
  it("insère les offres, puis une relance ne crée aucun doublon", async () => {
    const [first] = await collectGroup(1);
    expect(first).toMatchObject({ source: "acpe", found: 12, inserted: 12 });
    const [second] = await collectGroup(1);
    expect(second).toMatchObject({ found: 12, inserted: 0, updated: 0 });
    const rows = await testDb.select().from(schema.jobOffers);
    expect(rows).toHaveLength(12);
    const o = rows.find((r) => r.sourceRef === "4998")!;
    expect(o.description).toContain("Missions principales");
    expect(o.publishedAt).toBe("2026-12-09");
    const [src] = await testDb.select().from(schema.sources).where(eq(schema.sources.slug, "acpe"));
    expect(src.health).toBe("ok");
  });

  it("collecte aussi les sources personnalisées (groupe 2)", async () => {
    await testDb.insert(schema.sources).values({ slug: "custom-test", name: "Flux test", url: "https://exemple.org/feed", kind: "rss" });
    const results = await collectGroup(2);
    expect(results).toEqual([expect.objectContaining({ source: "custom-test", found: 2, inserted: 2 })]);
    const again = await collectGroup(2);
    expect(again[0]).toMatchObject({ inserted: 0 });
  });

  it("marque la source en panne si le site ne renvoie plus rien", async () => {
    const http = await import("@/lib/http");
    vi.spyOn(http, "politeFetchText").mockResolvedValue("<html>maintenance</html>");
    const [r] = await collectGroup(1);
    expect(r).toHaveProperty("error");
    const [src] = await testDb.select().from(schema.sources).where(eq(schema.sources.slug, "acpe"));
    expect(src.health).toBe("broken");
  });
});
