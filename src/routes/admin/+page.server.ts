import { fail, redirect } from '@sveltejs/kit';
import { desc, eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { requireAdmin } from '$lib/server/admin/access';
import {
	getAdminContent,
	hasRequiredTranslations,
	replaceFolioThemes,
	replaceSoulerAliases,
	validateFolioPublication
} from '$lib/server/admin/content';
import { db } from '$lib/server/db';
import {
	folioPrompts,
	folios,
	folioTranslations,
	soulers,
	soulerTranslations,
	themes,
	themeTranslations
} from '$lib/server/folio/schema';
import { deleteMedia, originalMediaUrl, uploadMedia } from '$lib/server/media';
import { contentLanguageSchema } from '$lib/content-language';
import {
	parseFolioOpenings,
	parseFolioResponse,
	serializeFolioOpenings
} from '$lib/server/folio/experience/response';
import { localeNames } from '$lib/language';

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
	if (!mediaBucket) throw new Error('当前环境未配置 MEDIA_BUCKET。');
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

type FolioMedia = Pick<typeof folios.$inferSelect, 'coverImage' | 'backgroundImage' | 'bgm'>;

async function saveFolioMedia(
	event: Parameters<Actions[keyof Actions]>[0],
	folioId: string,
	previous: FolioMedia,
	files: { coverImage: File | null; backgroundImage: File | null; bgm: File | null }
) {
	if (!Object.values(files).some(Boolean)) return;
	const mediaBucket = bucket(event);
	const uploads: Partial<Record<keyof FolioMedia, string>> = {};
	try {
		for (const [field, kind] of [
			['coverImage', 'cover'],
			['backgroundImage', 'background'],
			['bgm', 'bgm']
		] as const) {
			const file = files[field];
			if (file) uploads[field] = (await uploadMedia(mediaBucket, kind, folioId, file)).key;
		}
		if (Object.keys(uploads).length) {
			await db.update(folios).set(uploads).where(eq(folios.id, folioId));
		}
	} catch (error) {
		await Promise.all(Object.values(uploads).map((key) => deleteMedia(mediaBucket, key)));
		throw error;
	}
	await Promise.all(
		(Object.keys(uploads) as Array<keyof FolioMedia>).map((field) =>
			deleteMedia(mediaBucket, previous[field])
		)
	);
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
			prompts: folio.prompts.map(({ opening, ...prompt }) => ({
				...prompt,
				openings: parseFolioOpenings(opening)
			})),
			coverImageUrl: originalMediaUrl(folio.coverImage),
			backgroundImageUrl: originalMediaUrl(folio.backgroundImage),
			bgmUrl: originalMediaUrl(folio.bgm)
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
		if (!theme[0]) return failure('saveThemeBase', '未找到主题。');
		if (id) return { action: 'saveThemeBase', success: true, message: '主题已保存。' };
		return redirect(303, `/admin?section=themes&id=${theme[0].id}`);
	},

	saveThemeTranslation: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const lang = contentLanguageSchema.safeParse(text(data, 'lang'));
		const name = text(data, 'name');
		if (!lang.success || !name) {
			return failure('saveThemeTranslation', '主题、语言和名称均为必填项。');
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
			message: `${localeNames[lang.data]}内容已保存。`
		};
	},

	deleteTheme: async (event) => {
		requireAdmin(event.locals.user);
		const id = text(await event.request.formData(), 'id');
		await db.delete(themes).where(eq(themes.id, id));
		return redirect(303, '/admin?section=themes');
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
			const existing = await db.query.soulers.findFirst({
				where: eq(soulers.id, id),
				columns: { avatar: true }
			});
			if (!existing) return failure('saveSoulerBase', '未找到思想家。');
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
			if (
				!(await hasRequiredTranslations(soulerTranslations, soulerTranslations.soulerId, soulerId))
			) {
				return failure('saveSoulerBase', '确认前请先保存思想家的中文和英文内容。');
			}
			await db.update(soulers).set({ checked: true }).where(eq(soulers.id, soulerId));
		}

		if (id) return { action: 'saveSoulerBase', success: true, message: '思想家已保存。' };
		return redirect(303, `/admin?section=soulers&id=${soulerId}`);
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
		return { action: 'saveSoulerAliases', success: true, message: '别名已保存。' };
	},

	saveSoulerTranslation: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const lang = contentLanguageSchema.safeParse(text(data, 'lang'));
		const name = text(data, 'name');
		if (!lang.success || !name) {
			return failure('saveSoulerTranslation', '思想家、语言和名称均为必填项。');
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
			message: `${localeNames[lang.data]}内容已保存。`
		};
	},

	deleteSouler: async (event) => {
		requireAdmin(event.locals.user);
		const id = text(await event.request.formData(), 'id');
		const souler = await db.query.soulers.findFirst({
			where: eq(soulers.id, id),
			columns: { avatar: true }
		});
		if (!souler) return failure('deleteSouler', '未找到思想家。');
		await db.delete(soulers).where(eq(soulers.id, id));
		await deleteMedia(bucket(event), souler.avatar);
		return redirect(303, '/admin?section=soulers');
	},

	saveFolioBase: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const id = text(data, 'id');
		const soulerId = text(data, 'souler_id');
		const shouldFeature = data.get('featured') === 'on';
		const shouldPublish = data.get('is_public') === 'on';
		if (!soulerId) return failure('saveFolioBase', '请选择思想家。');
		const folioValues = { soulerId, featured: false, isPublic: false };
		let folioId = id;
		let previousMedia: FolioMedia = { coverImage: null, backgroundImage: null, bgm: null };
		if (id) {
			const existing = await db.query.folios.findFirst({
				where: eq(folios.id, id),
				columns: { coverImage: true, backgroundImage: true, bgm: true }
			});
			if (!existing) return failure('saveFolioBase', '未找到 Folio。');
			previousMedia = existing;
			await db.update(folios).set(folioValues).where(eq(folios.id, id));
		} else {
			const [{ id: createdId }] = await db
				.insert(folios)
				.values(folioValues)
				.returning({ id: folios.id });
			folioId = createdId;
		}

		try {
			await saveFolioMedia(event, folioId, previousMedia, {
				coverImage: uploadedFile(data, 'cover_file'),
				backgroundImage: uploadedFile(data, 'background_file'),
				bgm: uploadedFile(data, 'bgm_file')
			});
		} catch (error) {
			if (!id) await db.delete(folios).where(eq(folios.id, folioId));
			throw error;
		}

		if (shouldFeature || shouldPublish) {
			const message = await validateFolioPublication(folioId);
			if (message) return failure('saveFolioBase', message);
			await db
				.update(folios)
				.set({ featured: shouldFeature, isPublic: shouldPublish })
				.where(eq(folios.id, folioId));
		}
		if (id) return { action: 'saveFolioBase', success: true, message: 'Folio 已保存。' };
		return redirect(303, `/admin?section=folios&id=${folioId}`);
	},

	saveFolioTranslation: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const lang = contentLanguageSchema.safeParse(text(data, 'lang'));
		const title = text(data, 'title');
		if (!lang.success || !title) {
			return failure('saveFolioTranslation', 'Folio、语言和标题均为必填项。');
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
			message: `${localeNames[lang.data]}内容已保存。`
		};
	},

	saveFolioThemes: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const folioId = text(data, 'id');
		const themeIds = [...new Set(data.getAll('theme_ids').map(String).filter(Boolean))];
		await replaceFolioThemes(folioId, themeIds);
		const folio = await db.query.folios.findFirst({
			where: eq(folios.id, folioId),
			columns: { featured: true, isPublic: true }
		});
		if (folio?.isPublic || folio?.featured) {
			const message = await validateFolioPublication(folioId);
			if (message) {
				await db
					.update(folios)
					.set({ featured: false, isPublic: false })
					.where(eq(folios.id, folioId));
				return failure('saveFolioThemes', `${message} Folio 已取消精选并恢复为草稿。`);
			}
		}
		return { action: 'saveFolioThemes', success: true, message: '关联主题已保存。' };
	},

	saveFolioPrompt: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const folioId = text(data, 'id');
		const content = text(data, 'content');
		const prompts = await db.query.folioPrompts.findMany({
			where: eq(folioPrompts.folioId, folioId),
			columns: { id: true, version: true, isActive: true },
			orderBy: [desc(folioPrompts.version)]
		});
		const current = prompts.find((prompt) => prompt.isActive);
		if (!content) {
			if (current) await db.delete(folioPrompts).where(eq(folioPrompts.id, current.id));
			return { action: 'saveFolioPrompt', success: true, message: '当前提示词已移除。' };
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
		return { action: 'saveFolioPrompt', success: true, message: '当前提示词已保存。' };
	},

	saveFolioOpening: async (event) => {
		requireAdmin(event.locals.user);
		const data = await event.request.formData();
		const folioId = text(data, 'id');
		const lang = contentLanguageSchema.safeParse(text(data, 'lang'));
		if (!lang.success) return failure('saveFolioOpening', '语言无效。');
		const prompt = await db.query.folioPrompts.findFirst({
			where: (item, { and, eq }) => and(eq(item.folioId, folioId), eq(item.isActive, true)),
			columns: { id: true, opening: true }
		});
		if (!prompt) {
			return failure('saveFolioOpening', '请先保存系统提示词，再添加体验开场白。');
		}
		const openings = parseFolioOpenings(prompt.opening);
		const opening = text(data, 'opening');
		if (opening) {
			try {
				parseFolioResponse(opening);
			} catch {
				return failure(
					'saveFolioOpening',
					'开场白需要包含正文，以及 ---FOLIO_METADATA--- 后合法的 options 和 state。'
				);
			}
		}
		if (opening) openings[lang.data] = opening;
		else delete openings[lang.data];
		await db
			.update(folioPrompts)
			.set({ opening: serializeFolioOpenings(openings) })
			.where(eq(folioPrompts.id, prompt.id));
		return {
			action: 'saveFolioOpening',
			success: true,
			message: `${localeNames[lang.data]}开场白已保存。`
		};
	},

	deleteFolio: async (event) => {
		requireAdmin(event.locals.user);
		const id = text(await event.request.formData(), 'id');
		const folio = await db.query.folios.findFirst({
			where: eq(folios.id, id),
			columns: { coverImage: true, backgroundImage: true, bgm: true }
		});
		if (!folio) return failure('deleteFolio', '未找到 Folio。');
		await db.delete(folios).where(eq(folios.id, id));
		await Promise.all([
			deleteMedia(bucket(event), folio.coverImage),
			deleteMedia(bucket(event), folio.backgroundImage),
			deleteMedia(bucket(event), folio.bgm)
		]);
		return redirect(303, '/admin?section=folios');
	}
};
