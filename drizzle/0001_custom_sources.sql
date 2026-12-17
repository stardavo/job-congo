ALTER TABLE "sources" ALTER COLUMN "collect_group" SET DEFAULT 2;--> statement-breakpoint
ALTER TABLE "sources" ADD COLUMN "config" jsonb;--> statement-breakpoint
ALTER TABLE "sources" ADD COLUMN "country_hint" text;