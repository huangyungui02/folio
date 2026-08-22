ALTER TABLE "folio_translations" RENAME COLUMN "description" TO "introduction";--> statement-breakpoint
ALTER TABLE "folios" RENAME COLUMN "cover_image" TO "image_landscape";--> statement-breakpoint
ALTER TABLE "folios" RENAME COLUMN "background_image" TO "image_portrait";