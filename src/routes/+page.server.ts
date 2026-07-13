import { getLocale } from '$lib/paraglide/runtime';
import { contentLanguageForLocale, getPublicHome } from '$lib/server/folio-public-repository';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const locale = getLocale();
	return {
		content: await getPublicHome(contentLanguageForLocale(locale))
	};
};
