import { error } from '@sveltejs/kit';
import { getLocale } from '$lib/paraglide/runtime';
import { getPublicFolio } from '$lib/server/service/folio.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const folio = await getPublicFolio(params.id, getLocale());
	if (!folio) error(404, 'Folio not found');
	return { folio };
};
