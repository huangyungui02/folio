import { asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '$lib/server/db';
import {
	folios,
	folioThemes,
	folioTranslations,
	soulerAliases,
	soulerTranslations,
	soulers,
	themes,
	themeTranslations
} from '$lib/server/schema/folio.schema';

export const CONTENT_LANGUAGES = ['zh', 'en'] as const;
export type ContentLanguage = (typeof CONTENT_LANGUAGES)[number];

export function isContentLanguage(value: string): value is ContentLanguage {
	return (CONTENT_LANGUAGES as readonly string[]).includes(value);
}

export async function getAdminContent() {
	const [themeRows, soulerRows, folioRows] = await Promise.all([
		db.query.themes.findMany({
			with: { translations: true },
			orderBy: [asc(themes.key)]
		}),
		db.query.soulers.findMany({
			with: { aliases: true, translations: true },
			orderBy: [desc(soulers.updatedAt)]
		}),
		db.query.folios.findMany({
			with: { translations: true, themes: true, prompts: true },
			orderBy: [desc(folios.updatedAt)]
		})
	]);

	return { themes: themeRows, soulers: soulerRows, folios: folioRows };
}

export async function hasAllTranslations(
	table: typeof soulerTranslations | typeof folioTranslations | typeof themeTranslations,
	ownerColumn:
		| typeof soulerTranslations.soulerId
		| typeof folioTranslations.folioId
		| typeof themeTranslations.themeId,
	ownerId: string
) {
	const rows = await db.select({ lang: table.lang }).from(table).where(eq(ownerColumn, ownerId));
	const languages = new Set(rows.map((row) => row.lang));
	return CONTENT_LANGUAGES.every((language) => languages.has(language));
}

export async function validateFolioPublication(folioId: string) {
	const folio = await db.query.folios.findFirst({
		where: eq(folios.id, folioId),
		with: { themes: true }
	});
	if (!folio) return 'The Folio does not exist.';

	const [folioTranslated, souler, themeIds] = await Promise.all([
		hasAllTranslations(folioTranslations, folioTranslations.folioId, folioId),
		db.query.soulers.findFirst({ where: eq(soulers.id, folio.soulerId) }),
		Promise.resolve(folio.themes.map((theme) => theme.themeId))
	]);

	if (!folioTranslated)
		return 'Save both Chinese and English Folio translations before publishing.';
	if (!souler?.checked)
		return 'The assigned Souler must be approved before this Folio can be published.';
	if (
		!(await hasAllTranslations(soulerTranslations, soulerTranslations.soulerId, folio.soulerId))
	) {
		return 'The assigned Souler needs both Chinese and English translations before publishing.';
	}

	if (themeIds.length) {
		const translatedThemes = await db
			.select({ themeId: themeTranslations.themeId, lang: themeTranslations.lang })
			.from(themeTranslations)
			.where(inArray(themeTranslations.themeId, themeIds));
		const languagesByTheme = new Map<string, Set<string>>();
		for (const row of translatedThemes) {
			const languages = languagesByTheme.get(row.themeId) ?? new Set<string>();
			languages.add(row.lang);
			languagesByTheme.set(row.themeId, languages);
		}
		if (
			themeIds.some(
				(themeId) => !CONTENT_LANGUAGES.every((lang) => languagesByTheme.get(themeId)?.has(lang))
			)
		) {
			return 'Every selected Theme needs both Chinese and English translations before publishing.';
		}
	}

	return null;
}

export async function replaceSoulerAliases(soulerId: string, aliases: string[]) {
	await db.delete(soulerAliases).where(eq(soulerAliases.soulerId, soulerId));
	if (aliases.length) {
		await db.insert(soulerAliases).values(aliases.map((alias) => ({ soulerId, alias })));
	}
}

export async function replaceFolioThemes(folioId: string, themeIds: string[]) {
	await db.delete(folioThemes).where(eq(folioThemes.folioId, folioId));
	if (themeIds.length) {
		await db
			.insert(folioThemes)
			.values(themeIds.map((themeId, sortOrder) => ({ folioId, themeId, sortOrder })));
	}
}
