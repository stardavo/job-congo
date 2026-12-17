// Schéma de la base (noms en anglais, voir la correspondance en 6.0 de INST-EMPLOI-CG.MD).
import { sql } from "drizzle-orm";
import {
  boolean, date, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid, index, jsonb,
} from "drizzle-orm/pg-core";

export const categoryEnum = pgEnum("category", ["NGO", "PUBLIC_SECTOR", "OTHER", "OUTSIDE_CONGO"]);
export const opportunityTypeEnum = pgEnum("opportunity_type", [
  "job", "internship", "consultancy", "volunteer", "expression_of_interest", "tender", "scholarship", "other",
]);
export const contractTypeEnum = pgEnum("contract_type", ["CDI", "CDD", "temp", "other", "unknown"]);
export const jobFamilyEnum = pgEnum("job_family", ["communication", "it", "project_coordination", "other"]);
export const offerStatusEnum = pgEnum("offer_status", [
  "new", "active", "modified", "expired", "to_review", "rejected", "suspicious", "ignored",
]);
export const sourceHealthEnum = pgEnum("source_health", ["ok", "broken", "unknown"]);

/** Réglages d'une source personnalisée de type page HTML (sélecteurs CSS). */
export type CustomSourceConfig = {
  itemSelector?: string;
  titleSelector?: string;
  linkSelector?: string;
  dateSelector?: string;
  employerSelector?: string;
  locationSelector?: string;
};

export const sources = pgTable("sources", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(), // ex. "acpe"
  name: text("name").notNull(),
  url: text("url").notNull(),
  kind: text("kind").notNull(), // "connector" (code) | "rss" | "html" (ajoutées depuis la page Sources) | "manual"
  config: jsonb("config").$type<CustomSourceConfig>(),
  countryHint: text("country_hint"), // "CG" si la source ne publie que des offres au Congo-Brazzaville
  defaultCategory: categoryEnum("default_category"),
  collectGroup: integer("collect_group").notNull().default(2),
  enabled: boolean("enabled").notNull().default(true),
  health: sourceHealthEnum("health").notNull().default("unknown"),
  lastSuccessAt: timestamp("last_success_at", { withTimezone: true }),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const jobOffers = pgTable(
  "job_offers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sourceId: uuid("source_id").notNull().references(() => sources.id),
    sourceRef: text("source_ref").notNull(),
    url: text("url").notNull(),
    canonicalUrl: text("canonical_url").notNull(),
    title: text("title").notNull(),
    employerName: text("employer_name"),
    description: text("description"),
    country: text("country"), // code ISO : "CG", "CD"…
    city: text("city"),
    category: categoryEnum("category").notNull().default("OTHER"),
    opportunityType: opportunityTypeEnum("opportunity_type").notNull().default("job"),
    contractType: contractTypeEnum("contract_type").notNull().default("unknown"),
    sector: text("sector"),
    jobFamily: jobFamilyEnum("job_family").notNull().default("other"),
    isPriority: boolean("is_priority").notNull().default(false),
    priorityScore: integer("priority_score").notNull().default(0),
    experienceRequired: text("experience_required"),
    salaryText: text("salary_text"),
    publishedAt: date("published_at"),
    deadline: date("deadline"),
    applicationMethod: text("application_method"),
    language: text("language"),
    contentHash: text("content_hash").notNull(),
    status: offerStatusEnum("status").notNull().default("new"),
    reliabilityScore: integer("reliability_score"),
    resumeScore: integer("resume_score"),
    duplicateOf: uuid("duplicate_of"),
    raw: jsonb("raw"),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("job_offers_source_ref_uq").on(t.sourceId, t.sourceRef),
    index("job_offers_canonical_url_idx").on(t.canonicalUrl),
    index("job_offers_first_seen_idx").on(t.firstSeenAt),
    index("job_offers_category_idx").on(t.category),
  ],
);

export const collectionRuns = pgTable("collection_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  sourceId: uuid("source_id").notNull().references(() => sources.id),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  found: integer("found").notNull().default(0),
  inserted: integer("inserted").notNull().default(0),
  updated: integer("updated").notNull().default(0),
  error: text("error"),
});

export type JobOffer = typeof jobOffers.$inferSelect;
export type Source = typeof sources.$inferSelect;
export { sql };
