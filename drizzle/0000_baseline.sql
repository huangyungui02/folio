CREATE TABLE "accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"impersonated_by" text,
	CONSTRAINT "sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"access_expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"role" text,
	"banned" boolean DEFAULT false,
	"ban_reason" text,
	"ban_expires" timestamp,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verifications" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "access_redemptions" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"user_id" text NOT NULL,
	"days" integer NOT NULL,
	"issued_at" timestamp with time zone NOT NULL,
	"redeemed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "folio_prompts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"folio_id" uuid NOT NULL,
	"content" text,
	"direction" text,
	"rules" text,
	"version" integer DEFAULT 1 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "folio_prompts_version_check" CHECK ("folio_prompts"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "folio_run_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"folio_run_id" uuid NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"state" text,
	"is_context_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "folio_run_messages_role_check" CHECK ("folio_run_messages"."role" in ('user', 'assistant')),
	CONSTRAINT "folio_run_messages_state_check" CHECK (("folio_run_messages"."role" = 'assistant' and "folio_run_messages"."state" is not null)
				or ("folio_run_messages"."role" = 'user' and "folio_run_messages"."state" is null))
);
--> statement-breakpoint
CREATE TABLE "folio_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"folio_id" uuid NOT NULL,
	"context_states" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "folio_themes" (
	"folio_id" uuid NOT NULL,
	"theme_id" uuid NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "folio_themes_folio_id_theme_id_pk" PRIMARY KEY("folio_id","theme_id")
);
--> statement-breakpoint
CREATE TABLE "folio_translations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"folio_id" uuid NOT NULL,
	"lang" varchar(16) NOT NULL,
	"title" varchar(128) NOT NULL,
	"subtitle" text,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "folios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"souler_id" uuid NOT NULL,
	"cover_image" text,
	"background_image" text,
	"bgm" text,
	"featured" boolean DEFAULT false NOT NULL,
	"is_public" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "souler_aliases" (
	"souler_id" uuid NOT NULL,
	"alias" varchar(128) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "souler_translations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"souler_id" uuid NOT NULL,
	"lang" varchar(16) NOT NULL,
	"name" varchar(64) NOT NULL,
	"introduction" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "soulers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"wiki_id" varchar(32),
	"checked" boolean DEFAULT false NOT NULL,
	"avatar" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "themes_translations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"theme_id" uuid NOT NULL,
	"lang" varchar(16) NOT NULL,
	"name" varchar(128) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "themes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "folio_bookmarks" (
	"user_id" text NOT NULL,
	"folio_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "folio_bookmarks_user_id_folio_id_pk" PRIMARY KEY("user_id","folio_id")
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "access_redemptions" ADD CONSTRAINT "access_redemptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folio_prompts" ADD CONSTRAINT "folio_prompts_folio_id_folios_id_fk" FOREIGN KEY ("folio_id") REFERENCES "public"."folios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folio_run_messages" ADD CONSTRAINT "folio_run_messages_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folio_run_messages" ADD CONSTRAINT "folio_run_messages_folio_run_id_folio_runs_id_fk" FOREIGN KEY ("folio_run_id") REFERENCES "public"."folio_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folio_runs" ADD CONSTRAINT "folio_runs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folio_runs" ADD CONSTRAINT "folio_runs_folio_id_folios_id_fk" FOREIGN KEY ("folio_id") REFERENCES "public"."folios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folio_themes" ADD CONSTRAINT "folio_themes_folio_id_folios_id_fk" FOREIGN KEY ("folio_id") REFERENCES "public"."folios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folio_themes" ADD CONSTRAINT "folio_themes_theme_id_themes_id_fk" FOREIGN KEY ("theme_id") REFERENCES "public"."themes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folio_translations" ADD CONSTRAINT "folio_translations_folio_id_folios_id_fk" FOREIGN KEY ("folio_id") REFERENCES "public"."folios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folios" ADD CONSTRAINT "folios_souler_id_soulers_id_fk" FOREIGN KEY ("souler_id") REFERENCES "public"."soulers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "souler_aliases" ADD CONSTRAINT "souler_aliases_souler_id_soulers_id_fk" FOREIGN KEY ("souler_id") REFERENCES "public"."soulers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "souler_translations" ADD CONSTRAINT "souler_translations_souler_id_soulers_id_fk" FOREIGN KEY ("souler_id") REFERENCES "public"."soulers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "themes_translations" ADD CONSTRAINT "themes_translations_theme_id_themes_id_fk" FOREIGN KEY ("theme_id") REFERENCES "public"."themes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folio_bookmarks" ADD CONSTRAINT "folio_bookmarks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folio_bookmarks" ADD CONSTRAINT "folio_bookmarks_folio_id_folios_id_fk" FOREIGN KEY ("folio_id") REFERENCES "public"."folios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "accounts_userId_idx" ON "accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_userId_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verifications_identifier_idx" ON "verifications" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "access_redemptions_user_id_redeemed_at_idx" ON "access_redemptions" USING btree ("user_id","redeemed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "folio_prompts_folio_version_unique" ON "folio_prompts" USING btree ("folio_id","version");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_folio_prompts_one_active_per_folio" ON "folio_prompts" USING btree ("folio_id") WHERE "folio_prompts"."is_active" = true;--> statement-breakpoint
CREATE INDEX "idx_folio_run_messages_user_run_created" ON "folio_run_messages" USING btree ("user_id","folio_run_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_folio_run_messages_active_context" ON "folio_run_messages" USING btree ("user_id","folio_run_id","created_at","id") WHERE "folio_run_messages"."is_context_active" = true;--> statement-breakpoint
CREATE INDEX "idx_folio_run_messages_run_id" ON "folio_run_messages" USING btree ("folio_run_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_folio_runs_user_folio_updated_at" ON "folio_runs" USING btree ("user_id","folio_id","updated_at");--> statement-breakpoint
CREATE INDEX "idx_folio_runs_user_updated_at" ON "folio_runs" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "idx_folio_themes_folio_sort" ON "folio_themes" USING btree ("folio_id","sort_order");--> statement-breakpoint
CREATE INDEX "idx_folio_themes_theme_id" ON "folio_themes" USING btree ("theme_id");--> statement-breakpoint
CREATE UNIQUE INDEX "folio_translations_folio_lang_unique" ON "folio_translations" USING btree ("folio_id","lang");--> statement-breakpoint
CREATE INDEX "idx_folio_translations_lang_title" ON "folio_translations" USING btree ("lang","title");--> statement-breakpoint
CREATE INDEX "idx_folios_souler_id" ON "folios" USING btree ("souler_id");--> statement-breakpoint
CREATE INDEX "idx_folios_public_featured_created_at" ON "folios" USING btree ("featured","created_at") WHERE "folios"."is_public" = true;--> statement-breakpoint
CREATE INDEX "idx_souler_aliases_souler_id" ON "souler_aliases" USING btree ("souler_id");--> statement-breakpoint
CREATE UNIQUE INDEX "souler_aliases_alias_unique" ON "souler_aliases" USING btree ("alias");--> statement-breakpoint
CREATE UNIQUE INDEX "souler_translations_souler_lang_unique" ON "souler_translations" USING btree ("souler_id","lang");--> statement-breakpoint
CREATE INDEX "idx_souler_translations_lang_name" ON "souler_translations" USING btree ("lang","name");--> statement-breakpoint
CREATE INDEX "idx_soulers_wiki_id" ON "soulers" USING btree ("wiki_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_soulers_wiki_id_unique" ON "soulers" USING btree ("wiki_id") WHERE "soulers"."wiki_id" is not null;--> statement-breakpoint
CREATE INDEX "idx_soulers_checked_true_updated_at_desc" ON "soulers" USING btree ("updated_at") WHERE "soulers"."checked" = true;--> statement-breakpoint
CREATE UNIQUE INDEX "themes_translations_theme_lang_unique" ON "themes_translations" USING btree ("theme_id","lang");--> statement-breakpoint
CREATE INDEX "idx_themes_translations_lang_name" ON "themes_translations" USING btree ("lang","name");--> statement-breakpoint
CREATE UNIQUE INDEX "themes_key_unique" ON "themes" USING btree ("key");--> statement-breakpoint
CREATE INDEX "idx_folio_bookmarks_user_created_at" ON "folio_bookmarks" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_folio_bookmarks_folio_id" ON "folio_bookmarks" USING btree ("folio_id");