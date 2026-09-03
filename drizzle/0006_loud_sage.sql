ALTER TABLE "folio_prompts" RENAME COLUMN "direction" TO "instructions";--> statement-breakpoint
ALTER TABLE "folio_submissions" RENAME COLUMN "direction" TO "instructions";--> statement-breakpoint
ALTER TABLE "folio_prompts" ALTER COLUMN "instructions" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "folio_submissions" ALTER COLUMN "instructions" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "folio_prompts" DROP COLUMN "rules";--> statement-breakpoint
ALTER TABLE "folio_submissions" DROP COLUMN "rules";--> statement-breakpoint
UPDATE "folio_translations" SET "lang" = 'zh-CN' WHERE "lang" = 'zh-Hans';--> statement-breakpoint
UPDATE "folio_translations" SET "lang" = 'zh-TW' WHERE "lang" = 'zh-Hant';--> statement-breakpoint
UPDATE "souler_translations" SET "lang" = 'zh-CN' WHERE "lang" = 'zh-Hans';--> statement-breakpoint
UPDATE "souler_translations" SET "lang" = 'zh-TW' WHERE "lang" = 'zh-Hant';--> statement-breakpoint
UPDATE "themes_translations" SET "lang" = 'zh-CN' WHERE "lang" = 'zh-Hans';--> statement-breakpoint
UPDATE "themes_translations" SET "lang" = 'zh-TW' WHERE "lang" = 'zh-Hant';--> statement-breakpoint
UPDATE "folio_submissions"
SET "current_language" = CASE "current_language"
	WHEN 'zh-Hans' THEN 'zh-CN'
	WHEN 'zh-Hant' THEN 'zh-TW'
	ELSE "current_language"
END
WHERE "current_language" IN ('zh-Hans', 'zh-Hant');--> statement-breakpoint
UPDATE "folio_submissions"
SET "translations" = (
	SELECT jsonb_object_agg(
		CASE "key"
			WHEN 'zh-Hans' THEN 'zh-CN'
			WHEN 'zh-Hant' THEN 'zh-TW'
			ELSE "key"
		END,
		"value"
	)
	FROM jsonb_each("translations")
)
WHERE "translations" ?| ARRAY['zh-Hans', 'zh-Hant'];
