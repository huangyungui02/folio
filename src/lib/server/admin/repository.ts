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
} from '$lib/server/folio/schema';

export function getAdminThemes() {
	return db.query.themes.findMany({
		with: { translations: true },
		orderBy: [asc(themes.key)]
	});
}

export function getAdminSoulers() {
	return db.query.soulers.findMany({
		with: { aliases: true, translations: true },
		orderBy: [desc(soulers.updatedAt)]
	});
}

export function getAdminFolios() {
	return db.query.folios.findMany({
		with: { translations: true, themes: true, prompts: true },
		orderBy: [desc(folios.updatedAt)]
	});
}

export async function getSoulerTranslationLanguages(soulerId: string) {
	return db
		.select({ lang: soulerTranslations.lang })
		.from(soulerTranslations)
		.where(eq(soulerTranslations.soulerId, soulerId));
}

export async function getFolioPublicationState(folioId: string) {
	const folio = await db.query.folios.findFirst({
		where: eq(folios.id, folioId),
		columns: { soulerId: true },
		with: { themes: { columns: { themeId: true } } }
	});
	if (!folio) return null;

	const themeIds = folio.themes.map((theme) => theme.themeId);
	const [folioTranslation, souler, translatedThemes] = await Promise.all([
		db.query.folioTranslations.findFirst({
			where: eq(folioTranslations.folioId, folioId),
			columns: { folioId: true }
		}),
		folio.soulerId
			? db.query.soulers.findFirst({
					where: eq(soulers.id, folio.soulerId),
					columns: { checked: true },
					with: { translations: { columns: { lang: true } } }
				})
			: null,
		themeIds.length
			? db
					.selectDistinct({ themeId: themeTranslations.themeId })
					.from(themeTranslations)
					.where(inArray(themeTranslations.themeId, themeIds))
			: []
	]);

	return {
		folioHasTranslation: Boolean(folioTranslation),
		hasSouler: Boolean(folio.soulerId),
		soulerChecked: Boolean(souler?.checked),
		soulerHasTranslation: Boolean(souler?.translations.length),
		allThemesHaveTranslation: translatedThemes.length === themeIds.length
	};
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
