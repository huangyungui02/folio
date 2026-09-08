import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { folios } from '$lib/server/folio/schema';
import { originalMediaUrl, userAvatarUrl } from '$lib/server/media';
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
	const folioCards = await getPublicFolioCards(language);
	const themes = new Map<string, string>();
	for (const folio of folioCards) {
		for (const theme of folio.tags) themes.set(theme.id, theme.name);
	}

	return {
		themes: [...themes].map(([id, label]) => ({ id, label })),
		folios: folioCards
	};
}

export async function getAdminFolios() {
	const rows = await db.query.folios.findMany({
		columns: {
			id: true,
			primaryLocale: true,
			imageLandscape: true,
			imagePortrait: true,
			bgm: true,
			isPublic: true,
			soulerId: true,
			updatedAt: true
		},
		with: {
			user: { columns: { name: true } },
			translations: {
				columns: { lang: true, title: true, subtitle: true, introduction: true }
			},
			themes: { columns: { themeId: true } },
			prompts: { columns: { instructions: true, isActive: true } }
		},
		orderBy: [desc(folios.updatedAt)]
	});

	return rows.map((folio) => ({
		...folio,
		instructions: folio.prompts.find((prompt) => prompt.isActive)?.instructions ?? '',
		imageLandscapeUrl: originalMediaUrl(folio.imageLandscape),
		imagePortraitUrl: originalMediaUrl(folio.imagePortrait),
		bgmUrl: originalMediaUrl(folio.bgm)
	}));
}

export async function getPublicFolioCards(language: ContentLanguage, folioIds?: string[]) {
	if (folioIds?.length === 0) return [];

	const fallbackLanguages = contentLanguageFallbacks(language);
	const folioRows = await db.query.folios.findMany({
		where: folioIds
			? and(eq(folios.isPublic, true), inArray(folios.id, folioIds))
			: eq(folios.isPublic, true),
		columns: { id: true, imageLandscape: true },
		with: {
			user: {
				columns: { name: true, image: true }
			},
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
			}
		},
		orderBy: [desc(folios.featured), desc(folios.createdAt)],
		limit: folioIds ? undefined : 12
	});
	const cards = folioRows.flatMap((folio) => {
		const translation = byLanguage(folio.translations, language);
		if (!translation) return [];
		return [
			{
				id: folio.id,
				title: translation.title,
				subtitle: translation.subtitle ?? '',
				coverUrl: originalMediaUrl(folio.imageLandscape),
				author: folio.user
					? {
							name: folio.user.name,
							initials: initials(folio.user.name),
							avatarUrl: userAvatarUrl(folio.user.image)
						}
					: null,
				tags: folio.themes.flatMap((entry) => {
					const themeTranslation = byLanguage(entry.theme.translations, language);
					return themeTranslation ? [{ id: entry.themeId, name: themeTranslation.name }] : [];
				})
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

export async function getFolioDetail(
	id: string,
	language: ContentLanguage,
	includeUnpublished = false,
	viewerId?: string
) {
	const fallbackLanguages = contentLanguageFallbacks(language);
	const folio = await db.query.folios.findFirst({
		where: (item, { and, eq, or }) =>
			and(
				eq(item.id, id),
				includeUnpublished
					? undefined
					: or(eq(item.isPublic, true), viewerId ? eq(item.userId, viewerId) : undefined)
			),
		columns: { id: true, imageLandscape: true },
		with: {
			user: {
				columns: { name: true, image: true }
			},
			translations: {
				columns: { lang: true, title: true, subtitle: true, introduction: true },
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
	const author = folio.souler ? byLanguage(folio.souler.translations, language) : null;
	if (!translation) return null;

	return {
		id: folio.id,
		title: translation.title,
		subtitle: translation.subtitle ?? '',
		introduction: translation.introduction ?? '',
		coverUrl: originalMediaUrl(folio.imageLandscape),
		author: folio.user
			? {
					name: folio.user.name,
					initials: initials(folio.user.name),
					avatarUrl: userAvatarUrl(folio.user.image)
				}
			: null,
		themes: folio.themes.flatMap((entry) => {
			const themeTranslation = byLanguage(entry.theme.translations, language);
			return themeTranslation ? [{ id: entry.themeId, name: themeTranslation.name }] : [];
		}),
		soulers:
			folio.souler && author
				? [
						{
							id: folio.souler.id,
							name: author.name,
							introduction: author.introduction ?? '',
							initials: initials(author.name),
							avatarUrl: originalMediaUrl(folio.souler.avatar)
						}
					]
				: []
	};
}
