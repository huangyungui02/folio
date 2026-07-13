import { fail, redirect } from '@sveltejs/kit';
import { desc, eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { requireAdmin } from '$lib/server/admin';
import {
	getAdminContent,
	hasAllTranslations,
	replaceFolioThemes,
	replaceSoulerAliases,
	validateFolioPublication
} from '$lib/server/repository/folio.repository';
import { db } from '$lib/server/db';
import {
	folioPrompts,
	folios,
	folioTranslations,
	soulers,
	soulerTranslations,
	themes,
	themeTranslations
} from '$lib/server/schema/folio.schema';
import { deleteMedia, originalMediaUrl, uploadMedia } from '$lib/server/service/media.service';
import { contentLanguageSchema } from '$lib/content-language';
import { localizeHref } from '$lib/paraglide/runtime';

function text(data: FormData, name: string) {
	return data.get(name)?.toString().trim() ?? '';
}

function uploadedFile(data: FormData, name: string) {
	const file = data.get(name);
	return file instanceof File && file.size ? file : null;
}

function failure(action: string, message: string) {
	return fail(400, { action, message });
}

function bucket(event: Parameters<Actions[keyof Actions]>[0]) {
	const mediaBucket = event.platform?.env.MEDIA_BUCKET;
	if (!mediaBucket) throw new Error('MEDIA_BUCKET is not configured for this environment.');
	return mediaBucket;
}

async function saveSoulerImage(
	event: Parameters<Actions[keyof Actions]>[0],
	soulerId: string,
	previousKey: string | null,
	avatar: File | null
) {
	if (!avatar) return previousKey;
	const mediaBucket = bucket(event);
	const uploaded = await uploadMedia(mediaBucket, 'avatar', soulerId, avatar);
	try {
		await db.update(soulers).set({ avatar: uploaded.key }).where(eq(soulers.id, soulerId));
	} catch (error) {
		await deleteMedia(mediaBucket, uploaded.key);
		throw error;
	}
	if (previousKey) await deleteMedia(mediaBucket, previousKey);
	return uploaded.key;
}

async function saveFolioImage(
	event: Parameters<Actions[keyof Actions]>[0],
	folioId: string,
	previousKey: string | null,
	cover: File | null
) {
	if (!cover) return previousKey;
	const mediaBucket = bucket(event);
	const uploaded = await uploadMedia(mediaBucket, 'cover', folioId, cover);
	try {
		await db.update(folios).set({ coverImage: uploaded.key }).where(eq(folios.id, folioId));
	} catch (error) {
		await deleteMedia(mediaBucket, uploaded.key);
		throw error;
	}
	if (previousKey) await deleteMedia(mediaBucket, previousKey);
	return uploaded.key;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	requireAdmin(locals.user);
	const content = await getAdminContent();
	return {
		...content,
		soulers: content.soulers.map((souler) => ({
			...souler,
			avatarUrl: originalMediaUrl(souler.avatar)
		})),
		folios: content.folios.map((folio) => ({
			...folio,
			coverImageUrl: originalMediaUrl(folio.coverImage)
		})),
		section: ['themes', 'soulers', 'folios'].includes(url.searchParams.get('section') ?? '')
			? (url.searchParams.get('section') as 'themes' | 'soulers' | 'folios')
			: 'themes',
		selectedId: url.searchParams.get('id') ?? ''
	};
};

export const actions: Actions = {
	saveThemeBase: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const id = text(data, 'id');
		const key = text(data, 'key');

		const theme = id
			? await db.update(themes).set({ key }).where(eq(themes.id, id)).returning({ id: themes.id })
			: await db.insert(themes).values({ key }).returning({ id: themes.id });
		if (!theme[0]) return failure('saveThemeBase', 'Theme not found.');
		if (id) return { action: 'saveThemeBase', success: true, message: 'Theme saved.' };
		return redirect(303, localizeHref(`/admin?section=themes&id=${theme[0].id}`));
	},

	saveThemeTranslation: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const lang = contentLanguageSchema.safeParse(text(data, 'lang'));
		const name = text(data, 'name');
		if (!lang.success || !name) {
			return failure('saveThemeTranslation', 'Theme, language, and name are required.');
		}
		const themeId = text(data, 'id');
		await db
			.insert(themeTranslations)
			.values({ themeId, lang: lang.data, name })
			.onConflictDoUpdate({
				target: [themeTranslations.themeId, themeTranslations.lang],
				set: { name }
			});
		return {
			action: 'saveThemeTranslation',
			success: true,
			message: `${lang.data} translation saved.`
		};
	},

	deleteTheme: async (event) => {
		requireAdmin(event.locals.user);
		const id = text(await event.request.formData(), 'id');
		await db.delete(themes).where(eq(themes.id, id));
		return redirect(303, localizeHref('/admin?section=themes'));
	},

	saveSoulerBase: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const id = text(data, 'id');
		const wikiId = text(data, 'wiki_id') || null;
		const avatar = uploadedFile(data, 'avatar_file');
		const shouldApprove = data.get('checked') === 'on';
		let soulerId = id;
		let previousAvatar: string | null = null;

		if (id) {
			const existing = await db.query.soulers.findFirst({ where: eq(soulers.id, id) });
			if (!existing) return failure('saveSoulerBase', 'Souler not found.');
			previousAvatar = existing.avatar;
			await db.update(soulers).set({ wikiId, checked: false }).where(eq(soulers.id, id));
		} else {
			const [{ id: createdId }] = await db
				.insert(soulers)
				.values({ wikiId, checked: false })
				.returning({ id: soulers.id });
			soulerId = createdId;
		}
		try {
			await saveSoulerImage(event, soulerId, previousAvatar, avatar);
		} catch (error) {
			if (!id) await db.delete(soulers).where(eq(soulers.id, soulerId));
			throw error;
		}

		if (shouldApprove) {
			if (!(await hasAllTranslations(soulerTranslations, soulerTranslations.soulerId, soulerId))) {
				return failure(
					'saveSoulerBase',
					'Save both Chinese and English Souler translations before approving.'
				);
			}
			await db.update(soulers).set({ checked: true }).where(eq(soulers.id, soulerId));
		}

		if (id) return { action: 'saveSoulerBase', success: true, message: 'Souler saved.' };
		return redirect(303, localizeHref(`/admin?section=soulers&id=${soulerId}`));
	},

	saveSoulerAliases: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const aliases = [
			...new Set(
				text(data, 'aliases')
					.split('\n')
					.map((alias) => alias.trim())
					.filter(Boolean)
			)
		];
		await replaceSoulerAliases(text(data, 'id'), aliases);
		return { action: 'saveSoulerAliases', success: true, message: 'Aliases saved.' };
	},

	saveSoulerTranslation: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const lang = contentLanguageSchema.safeParse(text(data, 'lang'));
		const name = text(data, 'name');
		if (!lang.success || !name) {
			return failure('saveSoulerTranslation', 'Souler, language, and name are required.');
		}
		const soulerId = text(data, 'id');
		const introduction = text(data, 'introduction') || null;
		await db
			.insert(soulerTranslations)
			.values({ soulerId, lang: lang.data, name, introduction })
			.onConflictDoUpdate({
				target: [soulerTranslations.soulerId, soulerTranslations.lang],
				set: { name, introduction }
			});
		return {
			action: 'saveSoulerTranslation',
			success: true,
			message: `${lang.data} translation saved.`
		};
	},

	deleteSouler: async (event) => {
		requireAdmin(event.locals.user);
		const id = text(await event.request.formData(), 'id');
		const souler = await db.query.soulers.findFirst({ where: eq(soulers.id, id) });
		if (!souler) return failure('deleteSouler', 'Souler not found.');
		await db.delete(soulers).where(eq(soulers.id, id));
		await deleteMedia(bucket(event), souler.avatar);
		return redirect(303, localizeHref('/admin?section=soulers'));
	},

	saveFolioBase: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const id = text(data, 'id');
		const soulerId = text(data, 'souler_id');
		const shouldPublish = data.get('is_public') === 'on';
		if (!soulerId) return failure('saveFolioBase', 'Choose a Souler.');
		const folioValues = { soulerId, featured: data.get('featured') === 'on', isPublic: false };
		let folioId = id;
		let previousCover: string | null = null;
		if (id) {
			const existing = await db.query.folios.findFirst({ where: eq(folios.id, id) });
			if (!existing) return failure('saveFolioBase', 'Folio not found.');
			previousCover = existing.coverImage;
			await db.update(folios).set(folioValues).where(eq(folios.id, id));
		} else {
			const [{ id: createdId }] = await db
				.insert(folios)
				.values(folioValues)
				.returning({ id: folios.id });
			folioId = createdId;
		}

		try {
			await saveFolioImage(event, folioId, previousCover, uploadedFile(data, 'cover_file'));
		} catch (error) {
			if (!id) await db.delete(folios).where(eq(folios.id, folioId));
			throw error;
		}

		if (shouldPublish) {
			const message = await validateFolioPublication(folioId);
			if (message) return failure('saveFolioBase', message);
			await db.update(folios).set({ isPublic: true }).where(eq(folios.id, folioId));
		}
		if (id) return { action: 'saveFolioBase', success: true, message: 'Folio saved.' };
		return redirect(303, localizeHref(`/admin?section=folios&id=${folioId}`));
	},

	saveFolioTranslation: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const lang = contentLanguageSchema.safeParse(text(data, 'lang'));
		const title = text(data, 'title');
		if (!lang.success || !title) {
			return failure('saveFolioTranslation', 'Folio, language, and title are required.');
		}
		const folioId = text(data, 'id');
		const subtitle = text(data, 'subtitle') || null;
		const description = text(data, 'description') || null;
		await db
			.insert(folioTranslations)
			.values({
				folioId,
				lang: lang.data,
				title,
				subtitle,
				description
			})
			.onConflictDoUpdate({
				target: [folioTranslations.folioId, folioTranslations.lang],
				set: {
					title,
					subtitle,
					description
				}
			});
		return {
			action: 'saveFolioTranslation',
			success: true,
			message: `${lang.data} translation saved.`
		};
	},

	saveFolioThemes: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const folioId = text(data, 'id');
		const themeIds = [...new Set(data.getAll('theme_ids').map(String).filter(Boolean))];
		await replaceFolioThemes(folioId, themeIds);
		const folio = await db.query.folios.findFirst({ where: eq(folios.id, folioId) });
		if (folio?.isPublic) {
			const message = await validateFolioPublication(folioId);
			if (message) {
				await db.update(folios).set({ isPublic: false }).where(eq(folios.id, folioId));
				return failure('saveFolioThemes', `${message} The Folio was returned to draft.`);
			}
		}
		return { action: 'saveFolioThemes', success: true, message: 'Theme associations saved.' };
	},

	saveFolioPrompt: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const folioId = text(data, 'id');
		const content = text(data, 'content');
		const prompts = await db.query.folioPrompts.findMany({
			where: eq(folioPrompts.folioId, folioId),
			orderBy: [desc(folioPrompts.version)]
		});
		const current = prompts.find((prompt) => prompt.isActive);
		if (!content) {
			if (current) await db.delete(folioPrompts).where(eq(folioPrompts.id, current.id));
			return { action: 'saveFolioPrompt', success: true, message: 'Active prompt removed.' };
		}
		if (current) {
			await db.update(folioPrompts).set({ content }).where(eq(folioPrompts.id, current.id));
		} else {
			await db.insert(folioPrompts).values({
				folioId,
				content,
				version: (prompts[0]?.version ?? 0) + 1,
				isActive: true
			});
		}
		return { action: 'saveFolioPrompt', success: true, message: 'Active prompt saved.' };
	},

	deleteFolio: async (event) => {
		requireAdmin(event.locals.user);
		const id = text(await event.request.formData(), 'id');
		const folio = await db.query.folios.findFirst({ where: eq(folios.id, id) });
		if (!folio) return failure('deleteFolio', 'Folio not found.');
		await db.delete(folios).where(eq(folios.id, id));
		await deleteMedia(bucket(event), folio.coverImage);
		return redirect(303, localizeHref('/admin?section=folios'));
	}
};
