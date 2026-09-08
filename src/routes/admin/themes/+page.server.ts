import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { contentLanguageSchema } from '$lib/content-language';
import { localeNames } from '$lib/language';
import { m } from '$lib/paraglide/messages';
import { getAdminThemes } from '$lib/server/admin/repository';
import { db } from '$lib/server/db';
import { themes, themeTranslations } from '$lib/server/folio/schema';
import { text } from '../form';

export const load: PageServerLoad = async ({ url }) => {
	return {
		themes: await getAdminThemes(),
		selectedId: url.searchParams.get('id') ?? ''
	};
};

export const actions: Actions = {
	saveThemeBase: async (event) => {
		const data = await event.request.formData();
		const id = text(data, 'id');
		const key = text(data, 'key');

		const theme = id
			? await db.update(themes).set({ key }).where(eq(themes.id, id)).returning({ id: themes.id })
			: await db.insert(themes).values({ key }).returning({ id: themes.id });
		if (!theme[0])
			return fail(400, { action: 'saveThemeBase', message: m.admin_theme_not_found() });
		if (id) return { action: 'saveThemeBase', success: true, message: m.admin_theme_saved() };
		return redirect(303, `/admin/themes?id=${theme[0].id}`);
	},

	saveThemeTranslation: async (event) => {
		const data = await event.request.formData();
		const lang = contentLanguageSchema.safeParse(text(data, 'lang'));
		const name = text(data, 'name');
		if (!lang.success || !name) {
			return fail(400, {
				action: 'saveThemeTranslation',
				message: m.admin_theme_fields_required()
			});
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
			message: m.admin_language_content_saved({ language: localeNames[lang.data] })
		};
	},

	deleteTheme: async (event) => {
		const id = text(await event.request.formData(), 'id');
		await db.delete(themes).where(eq(themes.id, id));
		return redirect(303, '/admin/themes');
	}
};
