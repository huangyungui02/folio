ALTER TABLE "access_redemptions" RENAME TO "redemptions";--> statement-breakpoint
ALTER TABLE "redemptions" DROP CONSTRAINT "access_redemptions_user_id_users_id_fk";
--> statement-breakpoint
DROP INDEX "access_redemptions_user_id_redeemed_at_idx";--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "credits" integer DEFAULT 100 NOT NULL;--> statement-breakpoint
UPDATE "users" SET "credits" = 100;--> statement-breakpoint
ALTER TABLE "redemptions" ADD COLUMN "credits" integer;--> statement-breakpoint
ALTER TABLE "redemptions" ADD CONSTRAINT "redemptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "redemptions_user_id_redeemed_at_idx" ON "redemptions" USING btree ("user_id","redeemed_at");--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "access_expires_at";--> statement-breakpoint
ALTER TABLE "redemptions" DROP COLUMN "days";--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_credits_nonnegative" CHECK ("users"."credits" >= 0);
