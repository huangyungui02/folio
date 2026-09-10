ALTER TABLE "folio_submissions" DROP CONSTRAINT "folio_submissions_status_check";--> statement-breakpoint
ALTER TABLE "folio_submissions" ADD COLUMN "review_revision" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "folio_submissions" ADD CONSTRAINT "folio_submissions_status_check" CHECK ("folio_submissions"."status" in ('draft', 'pre_review', 'submitted', 'approved', 'rejected'));