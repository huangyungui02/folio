import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { contentLanguageSchema } from '$lib/content-language';
import { localeNames } from '$lib/language';
import { m } from '$lib/paraglide/messages';
import { getAdminSoulers, replaceSoulerAliases } from '$lib/server/admin/repository';
import { hasRequiredSoulerTranslations } from '$lib/server/admin/service';
import { db } from '$lib/server/db';
import { soulers, soulerTranslations } from '$lib/server/folio/schema';
import { deleteMedia, originalMediaUrl, uploadMedia } from '$lib/server/media';
import { text, uploadedFile } from '../form';

function bucket(event: RequestEvent) {
	const mediaBucket = event.platform?.env.MEDIA_BUCKET;
	if (!mediaBucket) throw new Error(m.admin_media_bucket_missing());
	return mediaBucket;
}

async function saveSoulerImage(
	event: RequestEvent,
	soulerId: string,
	previousKey: string | null,
	avatar: File | null
) {
	if (!avatar) return;
	const mediaBucket = bucket(event);
	const uploaded = await uploadMedia(mediaBucket, 'avatar', soulerId, avatar);
	try {
		await db.update(soulers).set({ avatar: uploaded.key }).where(eq(soulers.id, soulerId));
	} catch (error) {
		await deleteMedia(mediaBucket, uploaded.key);
		throw error;
	}
	if (previousKey) await deleteMedia(mediaBucket, previousKey);
}

export const load: PageServerLoad = async ({ url }) => {
	const soulers = await getAdminSoulers();
	return {
		soulers: soulers.map((souler) => ({
			...souler,
			avatarUrl: originalMediaUrl(souler.avatar)
		})),
		selectedId: url.searchParams.get('id') ?? ''
	};
};

export const actions: Actions = {
	saveSoulerBase: async (event) => {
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
			if (!existing)
				return fail(400, { action: 'saveSoulerBase', message: m.admin_souler_not_found() });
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
			if (!(await hasRequiredSoulerTranslations(soulerId))) {
				return fail(400, {
					action: 'saveSoulerBase',
					message: m.admin_souler_required_translations()
				});
			}
			await db.update(soulers).set({ checked: true }).where(eq(soulers.id, soulerId));
		}

		if (id) return { action: 'saveSoulerBase', success: true, message: m.admin_souler_saved() };
		return redirect(303, `/admin/soulers?id=${soulerId}`);
	},

	saveSoulerAliases: async (event) => {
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
		return { action: 'saveSoulerAliases', success: true, message: m.admin_aliases_saved() };
	},

	saveSoulerTranslation: async (event) => {
		const data = await event.request.formData();
		const lang = contentLanguageSchema.safeParse(text(data, 'lang'));
		const name = text(data, 'name');
		if (!lang.success || !name) {
			return fail(400, {
				action: 'saveSoulerTranslation',
				message: m.admin_souler_fields_required()
			});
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
			message: m.admin_language_content_saved({ language: localeNames[lang.data] })
		};
	},

	deleteSouler: async (event) => {
		const id = text(await event.request.formData(), 'id');
		const souler = await db.query.soulers.findFirst({
			where: eq(soulers.id, id),
			columns: { avatar: true }
		});
		if (!souler) return fail(400, { action: 'deleteSouler', message: m.admin_souler_not_found() });
		await db.delete(soulers).where(eq(soulers.id, id));
		await deleteMedia(bucket(event), souler.avatar);
		return redirect(303, '/admin/soulers');
	}
};
