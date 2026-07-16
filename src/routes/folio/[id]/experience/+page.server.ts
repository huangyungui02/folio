import { error, redirect } from '@sveltejs/kit';
import { getLocale, localizeHref } from '$lib/paraglide/runtime';
import { getExperienceFolio } from '$lib/server/folio/experience/repository';
import { toContentLanguage } from '$lib/language';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	if (!locals.user) redirect(303, localizeHref('/'));
	const folio = await getExperienceFolio(params.id, toContentLanguage(getLocale()));
	if (!folio) error(404, 'Folio not found.');
	return { folio: { id: folio.id, title: folio.title } };
};
