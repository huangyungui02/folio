ALTER TABLE "folio_submission_themes" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "folio_submission_translations" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "folio_submission_themes" CASCADE;--> statement-breakpoint
DROP TABLE "folio_submission_translations" CASCADE;--> statement-breakpoint
ALTER TABLE "folio_submissions" ADD COLUMN "translations" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "folio_submissions" ADD COLUMN "themes" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "folio_submissions" ADD CONSTRAINT "folio_submissions_themes_count_check" CHECK (cardinality("folio_submissions"."themes") <= 3);