ALTER TABLE "folio_submissions" RENAME COLUMN "current_language" TO "primary_locale";--> statement-breakpoint
ALTER TABLE "folios" ADD COLUMN "primary_locale" varchar(16);--> statement-breakpoint
UPDATE "folios" SET "primary_locale" = 'zh-CN';--> statement-breakpoint
ALTER TABLE "folios" ALTER COLUMN "primary_locale" SET NOT NULL;
