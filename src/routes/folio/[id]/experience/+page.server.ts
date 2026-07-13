import { error, redirect } from '@sveltejs/kit';
import { getLocale } from '$lib/paraglide/runtime';
import { getExperienceFolio } from '$lib/server/repository/folio-experience.repository';
import { contentLanguageForLocale } from '$lib/server/service/folio.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	if (!locals.user) {
		redirect(303, `/login?redirectTo=${encodeURIComponent(`${url.pathname}${url.search}`)}`);
	}
	const folio = await getExperienceFolio(params.id, contentLanguageForLocale(getLocale()));
	if (!folio) error(404, 'Folio not found.');
	return { folio: { id: folio.id, title: folio.title } };
};
