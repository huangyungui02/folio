CREATE TABLE "folio_submission_themes" (
	"submission_id" uuid NOT NULL,
	"name" varchar(128) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "folio_submission_themes_submission_id_name_pk" PRIMARY KEY("submission_id","name"),
	CONSTRAINT "folio_submission_themes_sort_order_check" CHECK ("folio_submission_themes"."sort_order" between 0 and 2)
);
--> statement-breakpoint
CREATE TABLE "folio_submission_translations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"lang" varchar(16) NOT NULL,
	"title" varchar(128) NOT NULL,
	"subtitle" text NOT NULL,
	"introduction" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "folio_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"current_language" varchar(16) NOT NULL,
	"direction" text,
	"rules" text,
	"related_person" text,
	"image_landscape" text,
	"image_portrait" text,
	"bgm" text,
	"publish_on_approval" boolean DEFAULT true NOT NULL,
	"review_message" text,
	"submitted_at" timestamp with time zone,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "folio_submissions_status_check" CHECK ("folio_submissions"."status" in ('draft', 'submitted', 'approved', 'rejected'))
);
--> statement-breakpoint
ALTER TABLE "folio_translations" ALTER COLUMN "subtitle" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "folio_translations" ALTER COLUMN "introduction" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "folios" ADD COLUMN "user_id" text;--> statement-breakpoint
ALTER TABLE "folio_submission_themes" ADD CONSTRAINT "folio_submission_themes_submission_id_folio_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."folio_submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folio_submission_translations" ADD CONSTRAINT "folio_submission_translations_submission_id_folio_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."folio_submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folio_submissions" ADD CONSTRAINT "folio_submissions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_folio_submission_themes_submission_sort" ON "folio_submission_themes" USING btree ("submission_id","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "folio_submission_translations_submission_lang_unique" ON "folio_submission_translations" USING btree ("submission_id","lang");--> statement-breakpoint
CREATE INDEX "idx_folio_submission_translations_submission_id" ON "folio_submission_translations" USING btree ("submission_id");--> statement-breakpoint
CREATE INDEX "idx_folio_submissions_user_updated_at" ON "folio_submissions" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "idx_folio_submissions_status_submitted_at" ON "folio_submissions" USING btree ("status","submitted_at");--> statement-breakpoint
ALTER TABLE "folios" ADD CONSTRAINT "folios_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_folios_user_id" ON "folios" USING btree ("user_id");