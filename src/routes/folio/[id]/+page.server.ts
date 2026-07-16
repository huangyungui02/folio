import { error } from '@sveltejs/kit';
import { getLocale } from '$lib/paraglide/runtime';
import { getPublicFolio } from '$lib/server/folio/service';
import { toContentLanguage } from '$lib/language';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const folio = await getPublicFolio(params.id, toContentLanguage(getLocale()));
	if (!folio) error(404, 'Folio not found');
	return { folio };
};
