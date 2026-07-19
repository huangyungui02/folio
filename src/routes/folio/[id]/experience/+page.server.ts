import { error, redirect } from '@sveltejs/kit';
import { getLocale, localizeHref } from '$lib/paraglide/runtime';
import { getFolioExperiencePage } from '$lib/server/folio/experience/service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	if (!locals.user) redirect(303, localizeHref('/'));
	const experience = await getFolioExperiencePage(locals.user.id, params.id, getLocale());
	if (!experience) error(404, 'Folio not found.');
	return experience;
};
