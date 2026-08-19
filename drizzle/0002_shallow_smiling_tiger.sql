ALTER TABLE "folios" DROP CONSTRAINT "folios_souler_id_soulers_id_fk";
--> statement-breakpoint
ALTER TABLE "folios" ALTER COLUMN "souler_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "folios" ADD CONSTRAINT "folios_souler_id_soulers_id_fk" FOREIGN KEY ("souler_id") REFERENCES "public"."soulers"("id") ON DELETE set null ON UPDATE no action;