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
import { REQUIRED_CONTENT_LANGUAGES } from '$lib/content-language';

export async function getAdminContent() {
	const themeRows = await db.query.themes.findMany({
		with: { translations: true },
		orderBy: [asc(themes.key)]
	});
	const soulerRows = await db.query.soulers.findMany({
		with: { aliases: true, translations: true },
		orderBy: [desc(soulers.updatedAt)]
	});
	const folioRows = await db.query.folios.findMany({
		with: { translations: true, themes: true, prompts: true },
		orderBy: [desc(folios.updatedAt)]
	});

	return { themes: themeRows, soulers: soulerRows, folios: folioRows };
}

export async function hasRequiredTranslations(
	table: typeof soulerTranslations | typeof folioTranslations | typeof themeTranslations,
	ownerColumn:
		| typeof soulerTranslations.soulerId
		| typeof folioTranslations.folioId
		| typeof themeTranslations.themeId,
	ownerId: string
) {
	const rows = await db.select({ lang: table.lang }).from(table).where(eq(ownerColumn, ownerId));
	const languages = new Set(rows.map((row) => row.lang));
	return REQUIRED_CONTENT_LANGUAGES.every((language) => languages.has(language));
}

async function hasAnyTranslation(
	table: typeof soulerTranslations | typeof folioTranslations | typeof themeTranslations,
	ownerColumn:
		| typeof soulerTranslations.soulerId
		| typeof folioTranslations.folioId
		| typeof themeTranslations.themeId,
	ownerId: string
) {
	const rows = await db
		.select({ lang: table.lang })
		.from(table)
		.where(eq(ownerColumn, ownerId))
		.limit(1);
	return rows.length > 0;
}

export async function validateFolioPublication(folioId: string) {
	const folio = await db.query.folios.findFirst({
		where: eq(folios.id, folioId),
		columns: { soulerId: true },
		with: { themes: { columns: { themeId: true } } }
	});
	if (!folio) return 'Folio 不存在。';

	const folioTranslated = await hasAnyTranslation(
		folioTranslations,
		folioTranslations.folioId,
		folioId
	);
	const souler = await db.query.soulers.findFirst({
		where: eq(soulers.id, folio.soulerId),
		columns: { checked: true }
	});
	const themeIds = folio.themes.map((theme) => theme.themeId);

	if (!folioTranslated) return '精选或公开发布前，请先保存 Folio 的任意一种语言内容。';
	if (!souler?.checked) return '精选或公开发布 Folio 前，需要先确认所选思想家。';
	if (!(await hasAnyTranslation(soulerTranslations, soulerTranslations.soulerId, folio.soulerId))) {
		return '精选或公开发布前，请先保存所选思想家的任意一种语言内容。';
	}

	if (themeIds.length) {
		const translatedThemes = await db
			.selectDistinct({ themeId: themeTranslations.themeId })
			.from(themeTranslations)
			.where(inArray(themeTranslations.themeId, themeIds));
		const translatedThemeIds = new Set(translatedThemes.map((row) => row.themeId));
		if (themeIds.some((themeId) => !translatedThemeIds.has(themeId))) {
			return '精选或公开发布前，请先为全部所选主题各保存任意一种语言内容。';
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
