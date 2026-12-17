CREATE TYPE "public"."category" AS ENUM('NGO', 'PUBLIC_SECTOR', 'OTHER', 'OUTSIDE_CONGO');--> statement-breakpoint
CREATE TYPE "public"."contract_type" AS ENUM('CDI', 'CDD', 'temp', 'other', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."job_family" AS ENUM('communication', 'it', 'project_coordination', 'other');--> statement-breakpoint
CREATE TYPE "public"."offer_status" AS ENUM('new', 'active', 'modified', 'expired', 'to_review', 'rejected', 'suspicious', 'ignored');--> statement-breakpoint
CREATE TYPE "public"."opportunity_type" AS ENUM('job', 'internship', 'consultancy', 'volunteer', 'expression_of_interest', 'tender', 'scholarship', 'other');--> statement-breakpoint
CREATE TYPE "public"."source_health" AS ENUM('ok', 'broken', 'unknown');--> statement-breakpoint
CREATE TABLE "collection_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_id" uuid NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"found" integer DEFAULT 0 NOT NULL,
	"inserted" integer DEFAULT 0 NOT NULL,
	"updated" integer DEFAULT 0 NOT NULL,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "job_offers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_id" uuid NOT NULL,
	"source_ref" text NOT NULL,
	"url" text NOT NULL,
	"canonical_url" text NOT NULL,
	"title" text NOT NULL,
	"employer_name" text,
	"description" text,
	"country" text,
	"city" text,
	"category" "category" DEFAULT 'OTHER' NOT NULL,
	"opportunity_type" "opportunity_type" DEFAULT 'job' NOT NULL,
	"contract_type" "contract_type" DEFAULT 'unknown' NOT NULL,
	"sector" text,
	"job_family" "job_family" DEFAULT 'other' NOT NULL,
	"is_priority" boolean DEFAULT false NOT NULL,
	"priority_score" integer DEFAULT 0 NOT NULL,
	"experience_required" text,
	"salary_text" text,
	"published_at" date,
	"deadline" date,
	"application_method" text,
	"language" text,
	"content_hash" text NOT NULL,
	"status" "offer_status" DEFAULT 'new' NOT NULL,
	"reliability_score" integer,
	"resume_score" integer,
	"duplicate_of" uuid,
	"raw" jsonb,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"url" text NOT NULL,
	"kind" text NOT NULL,
	"default_category" "category",
	"collect_group" integer DEFAULT 1 NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"health" "source_health" DEFAULT 'unknown' NOT NULL,
	"last_success_at" timestamp with time zone,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sources_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "collection_runs" ADD CONSTRAINT "collection_runs_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_offers" ADD CONSTRAINT "job_offers_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "job_offers_source_ref_uq" ON "job_offers" USING btree ("source_id","source_ref");--> statement-breakpoint
CREATE INDEX "job_offers_canonical_url_idx" ON "job_offers" USING btree ("canonical_url");--> statement-breakpoint
CREATE INDEX "job_offers_first_seen_idx" ON "job_offers" USING btree ("first_seen_at");--> statement-breakpoint
CREATE INDEX "job_offers_category_idx" ON "job_offers" USING btree ("category");