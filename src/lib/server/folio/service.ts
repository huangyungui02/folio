import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { folios, themes } from '$lib/server/folio/schema';
import { originalMediaUrl } from '$lib/server/media';
import { contentLanguageFallbacks, type ContentLanguage } from '$lib/content-language';

function byLanguage<T extends { lang: string }>(rows: T[], language: ContentLanguage) {
	for (const candidate of contentLanguageFallbacks(language)) {
		const translation = rows.find((row) => row.lang === candidate);
		if (translation) return translation;
	}
	return null;
}

function initials(name: string) {
	return name.trim().slice(0, 1).toUpperCase() || 'F';
}

export async function getPublicHome(language: ContentLanguage) {
	const fallbackLanguages = contentLanguageFallbacks(language);
	const themeRows = await db.query.themes.findMany({
		columns: { id: true },
		with: {
			translations: {
				columns: { lang: true, name: true },
				where: (translation, { inArray }) => inArray(translation.lang, fallbackLanguages)
			}
		},
		orderBy: [asc(themes.key)],
		limit: 12
	});
	const folioCards = await getPublicFolioCards(language);
	return {
		themes: themeRows.flatMap((theme) => {
			const translation = byLanguage(theme.translations, language);
			return translation ? [{ id: theme.id, label: translation.name }] : [];
		}),
		folios: folioCards
	};
}

export async function getPublicFolioCards(language: ContentLanguage, folioIds?: string[]) {
	if (folioIds?.length === 0) return [];

	const fallbackLanguages = contentLanguageFallbacks(language);
	const folioRows = await db.query.folios.findMany({
		where: folioIds
			? and(eq(folios.isPublic, true), inArray(folios.id, folioIds))
			: eq(folios.isPublic, true),
		columns: { id: true, coverImage: true },
		with: {
			translations: {
				columns: { lang: true, title: true, subtitle: true },
				where: (translation, { inArray }) => inArray(translation.lang, fallbackLanguages)
			},
			themes: {
				columns: { themeId: true },
				with: {
					theme: {
						columns: { id: true },
						with: {
							translations: {
								columns: { lang: true, name: true },
								where: (translation, { inArray }) => inArray(translation.lang, fallbackLanguages)
							}
						}
					}
				},
				orderBy: (item, { asc }) => [asc(item.sortOrder)]
			},
			souler: {
				columns: { id: true },
				with: {
					translations: {
						columns: { lang: true, name: true },
						where: (translation, { inArray }) => inArray(translation.lang, fallbackLanguages)
					}
				}
			}
		},
		orderBy: [desc(folios.featured), desc(folios.createdAt)],
		limit: folioIds ? undefined : 12
	});
	const cards = folioRows.flatMap((folio) => {
		const translation = byLanguage(folio.translations, language);
		const author = byLanguage(folio.souler.translations, language);
		if (!translation || !author) return [];
		return [
			{
				id: folio.id,
				title: translation.title,
				subtitle: translation.subtitle ?? '',
				coverUrl: originalMediaUrl(folio.coverImage),
				tags: folio.themes
					.flatMap((entry) => {
						const themeTranslation = byLanguage(entry.theme.translations, language);
						return themeTranslation ? [themeTranslation.name] : [];
					})
					.slice(0, 3)
			}
		];
	});

	if (!folioIds) return cards;
	const cardsById = new Map(cards.map((folio) => [folio.id, folio]));
	return folioIds.flatMap((id) => {
		const folio = cardsById.get(id);
		return folio ? [folio] : [];
	});
}

export async function getPublicFolio(id: string, language: ContentLanguage) {
	const fallbackLanguages = contentLanguageFallbacks(language);
	const folio = await db.query.folios.findFirst({
		where: (item, { and, eq }) => and(eq(item.id, id), eq(item.isPublic, true)),
		columns: { id: true, coverImage: true },
		with: {
			translations: {
				columns: { lang: true, title: true, subtitle: true, description: true },
				where: (translation, { inArray }) => inArray(translation.lang, fallbackLanguages)
			},
			themes: {
				columns: { themeId: true },
				with: {
					theme: {
						columns: { id: true },
						with: {
							translations: {
								columns: { lang: true, name: true },
								where: (translation, { inArray }) => inArray(translation.lang, fallbackLanguages)
							}
						}
					}
				},
				orderBy: (item, { asc }) => [asc(item.sortOrder)]
			},
			souler: {
				columns: { id: true, avatar: true },
				with: {
					translations: {
						columns: { lang: true, name: true, introduction: true },
						where: (translation, { inArray }) => inArray(translation.lang, fallbackLanguages)
					}
				}
			}
		}
	});

	if (!folio) return null;
	const translation = byLanguage(folio.translations, language);
	const author = byLanguage(folio.souler.translations, language);
	if (!translation || !author) return null;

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
		soulers: [
			{
				id: folio.souler.id,
				name: author.name,
				introduction: author.introduction ?? '',
				initials: initials(author.name),
				avatarUrl: originalMediaUrl(folio.souler.avatar)
			}
		]
	};
}
