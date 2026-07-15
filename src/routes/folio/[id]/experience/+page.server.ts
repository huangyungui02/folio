import { error, redirect } from '@sveltejs/kit';
import { getLocale, localizeHref } from '$lib/paraglide/runtime';
import { getExperienceFolio } from '$lib/server/repository/folio-experience.repository';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	if (!locals.user) redirect(303, localizeHref('/'));
	const folio = await getExperienceFolio(params.id, getLocale());
	if (!folio) error(404, 'Folio not found.');
	return { folio: { id: folio.id, title: folio.title } };
};
