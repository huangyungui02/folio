import { asc, desc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { folios, soulers, themes } from '$lib/server/schema/folio.schema';
import { originalMediaUrl } from '$lib/server/service/media.service';

export type PublicContentLanguage = 'zh' | 'en';

export function contentLanguageForLocale(locale: string): PublicContentLanguage {
	return locale === 'zh-hans' ? 'zh' : 'en';
}

function byLanguage<T extends { lang: string }>(rows: T[], language: PublicContentLanguage) {
	return rows.find((row) => row.lang === language) ?? null;
}

function initials(name: string) {
	return name.trim().slice(0, 1).toUpperCase() || 'F';
}

export async function getPublicHome(language: PublicContentLanguage) {
	const [themeRows, folioRows, soulerRows] = await Promise.all([
		db.query.themes.findMany({
			with: { translations: true },
			orderBy: [asc(themes.key)],
			limit: 12
		}),
		db.query.folios.findMany({
			where: eq(folios.isPublic, true),
			with: {
				translations: true,
				themes: {
					with: { theme: { with: { translations: true } } },
					orderBy: (item, { asc }) => [asc(item.sortOrder)]
				},
				souler: { with: { translations: true } }
			},
			orderBy: [desc(folios.featured), desc(folios.createdAt)],
			limit: 12
		}),
		db.query.soulers.findMany({
			where: eq(soulers.checked, true),
			with: { translations: true },
			orderBy: [desc(soulers.updatedAt)],
			limit: 12
		})
	]);

	return {
		themes: themeRows.flatMap((theme) => {
			const translation = byLanguage(theme.translations, language);
			return translation ? [{ id: theme.id, label: translation.name }] : [];
		}),
		folios: folioRows.flatMap((folio) => {
			const translation = byLanguage(folio.translations, language);
			const author = byLanguage(folio.souler.translations, language);
			if (!translation || !author) return [];
			return [
				{
					id: folio.id,
					title: translation.title,
					subtitle: translation.subtitle ?? '',
					description: translation.description ?? '',
					author: author.name,
					coverUrl: originalMediaUrl(folio.coverImage),
					tags: folio.themes
						.flatMap((entry) => {
							const themeTranslation = byLanguage(entry.theme.translations, language);
							return themeTranslation ? [themeTranslation.name] : [];
						})
						.slice(0, 3)
				}
			];
		}),
		soulers: soulerRows.flatMap((souler) => {
			const translation = byLanguage(souler.translations, language);
			if (!translation) return [];
			return [
				{
					id: souler.id,
					name: translation.name,
					introduction: translation.introduction ?? '',
					initials: initials(translation.name),
					avatarUrl: originalMediaUrl(souler.avatar)
				}
			];
		})
	};
}

export async function getPublicFolio(id: string, language: PublicContentLanguage) {
	const folio = await db.query.folios.findFirst({
		where: (item, { and, eq }) => and(eq(item.id, id), eq(item.isPublic, true)),
		with: {
			translations: true,
			themes: {
				with: { theme: { with: { translations: true } } },
				orderBy: (item, { asc }) => [asc(item.sortOrder)]
			},
			souler: { with: { translations: true } }
		}
	});

	if (!folio) return null;
	const translation = byLanguage(folio.translations, language);
	const author = byLanguage(folio.souler.translations, language);
	if (!translation || !author) return null;

	const relatedSoulers = await db.query.soulers.findMany({
		where: eq(soulers.checked, true),
		with: { translations: true },
		orderBy: [desc(soulers.updatedAt)],
		limit: 6
	});

	return {
		id: folio.id,
		title: translation.title,
		subtitle: translation.subtitle ?? '',
		description: translation.description ?? '',
		coverUrl: originalMediaUrl(folio.coverImage),
		themes: folio.themes.flatMap((entry) => {
			const themeTranslation = byLanguage(entry.theme.translations, language);
			return themeTranslation ? [{ id: entry.themeId, name: themeTranslation.name }] : [];
		}),
		author: {
			id: folio.souler.id,
			name: author.name,
			englishName: byLanguage(folio.souler.translations, 'en')?.name ?? '',
			introduction: author.introduction ?? '',
			initials: initials(author.name),
			avatarUrl: originalMediaUrl(folio.souler.avatar)
		},
		soulers: relatedSoulers.flatMap((souler) => {
			const soulerTranslation = byLanguage(souler.translations, language);
			if (!soulerTranslation) return [];
			return [
				{
					id: souler.id,
					name: soulerTranslation.name,
					englishName: byLanguage(souler.translations, 'en')?.name ?? '',
					initials: initials(soulerTranslation.name),
					avatarUrl: originalMediaUrl(souler.avatar)
				}
			];
		})
	};
}
