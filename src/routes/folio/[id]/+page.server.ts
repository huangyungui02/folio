import { error } from '@sveltejs/kit';
import { getLocale } from '$lib/paraglide/runtime';
import { contentLanguageForLocale, getPublicFolio } from '$lib/server/folio-public-repository';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const folio = await getPublicFolio(params.id, contentLanguageForLocale(getLocale()));
	if (!folio) error(404, 'Folio not found');
	return { folio };
};
