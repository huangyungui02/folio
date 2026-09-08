DROP INDEX "idx_folios_public_featured_created_at";--> statement-breakpoint
CREATE INDEX "idx_folios_public_updated_at_desc" ON "folios" USING btree ("updated_at" DESC NULLS LAST) WHERE "folios"."is_public" = true;--> statement-breakpoint
ALTER TABLE "folios" DROP COLUMN "featured";