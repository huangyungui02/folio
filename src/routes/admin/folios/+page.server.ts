import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { desc, eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { contentLanguageSchema } from '$lib/content-language';
import { localeNames } from '$lib/language';
import { replaceFolioThemes } from '$lib/server/admin/repository';
import { getAdminFolioContent, validateFolioPublication } from '$lib/server/admin/service';
import { db } from '$lib/server/db';
import { folioPrompts, folios, folioTranslations } from '$lib/server/folio/schema';
import {
	parseFolioOpenings,
	parseFolioResponse,
	serializeFolioOpenings
} from '$lib/server/folio/experience/response';
import { deleteMedia, originalMediaUrl, uploadMedia } from '$lib/server/media';
import { text, uploadedFile } from '../form';

function bucket(event: RequestEvent) {
	const mediaBucket = event.platform?.env.MEDIA_BUCKET;
	if (!mediaBucket) throw new Error('当前环境未配置 MEDIA_BUCKET。');
	return mediaBucket;
}

type FolioMedia = Pick<typeof folios.$inferSelect, 'coverImage' | 'backgroundImage' | 'bgm'>;

async function saveFolioMedia(
	event: RequestEvent,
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

export const load: PageServerLoad = async ({ url }) => {
	const content = await getAdminFolioContent();
	return {
		...content,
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
		selectedId: url.searchParams.get('id') ?? ''
	};
};

export const actions: Actions = {
	saveFolioBase: async (event) => {
		const data = await event.request.formData();
		const id = text(data, 'id');
		const soulerId = text(data, 'souler_id');
		const shouldFeature = data.get('featured') === 'on';
		const shouldPublish = data.get('is_public') === 'on';
		if (!soulerId) return fail(400, { action: 'saveFolioBase', message: '请选择思想家。' });
		const folioValues = { soulerId, featured: false, isPublic: false };
		let folioId = id;
		let previousMedia: FolioMedia = { coverImage: null, backgroundImage: null, bgm: null };
		if (id) {
			const existing = await db.query.folios.findFirst({
				where: eq(folios.id, id),
				columns: { coverImage: true, backgroundImage: true, bgm: true }
			});
			if (!existing) return fail(400, { action: 'saveFolioBase', message: '未找到 Folio。' });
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
			if (message) return fail(400, { action: 'saveFolioBase', message });
			await db
				.update(folios)
				.set({ featured: shouldFeature, isPublic: shouldPublish })
				.where(eq(folios.id, folioId));
		}
		if (id) return { action: 'saveFolioBase', success: true, message: 'Folio 已保存。' };
		return redirect(303, `/admin/folios?id=${folioId}`);
	},

	saveFolioTranslation: async (event) => {
		const data = await event.request.formData();
		const lang = contentLanguageSchema.safeParse(text(data, 'lang'));
		const title = text(data, 'title');
		if (!lang.success || !title) {
			return fail(400, {
				action: 'saveFolioTranslation',
				message: 'Folio、语言和标题均为必填项。'
			});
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
				return fail(400, {
					action: 'saveFolioThemes',
					message: `${message} Folio 已取消精选并恢复为草稿。`
				});
			}
		}
		return { action: 'saveFolioThemes', success: true, message: '关联主题已保存。' };
	},

	saveFolioPrompt: async (event) => {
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
		const data = await event.request.formData();
		const folioId = text(data, 'id');
		const lang = contentLanguageSchema.safeParse(text(data, 'lang'));
		if (!lang.success) return fail(400, { action: 'saveFolioOpening', message: '语言无效。' });
		const prompt = await db.query.folioPrompts.findFirst({
			where: (item, { and, eq }) => and(eq(item.folioId, folioId), eq(item.isActive, true)),
			columns: { id: true, opening: true }
		});
		if (!prompt) {
			return fail(400, {
				action: 'saveFolioOpening',
				message: '请先保存系统提示词，再添加体验开场白。'
			});
		}
		const openings = parseFolioOpenings(prompt.opening);
		const opening = text(data, 'opening');
		if (opening) {
			try {
				parseFolioResponse(opening);
			} catch {
				return fail(400, {
					action: 'saveFolioOpening',
					message: '开场白需要包含正文，以及 <metadata> 标签内合法的 options 和 state。'
				});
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
		const id = text(await event.request.formData(), 'id');
		const folio = await db.query.folios.findFirst({
			where: eq(folios.id, id),
			columns: { coverImage: true, backgroundImage: true, bgm: true }
		});
		if (!folio) return fail(400, { action: 'deleteFolio', message: '未找到 Folio。' });
		await db.delete(folios).where(eq(folios.id, id));
		await Promise.all([
			deleteMedia(bucket(event), folio.coverImage),
			deleteMedia(bucket(event), folio.backgroundImage),
			deleteMedia(bucket(event), folio.bgm)
		]);
		return redirect(303, '/admin/folios');
	}
};
