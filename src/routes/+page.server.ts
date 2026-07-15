import { getLocale } from '$lib/paraglide/runtime';
import { getAuth } from '$lib/server/auth';
import { getPublicHome } from '$lib/server/service/folio.service';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const locale = getLocale();
	return {
		content: await getPublicHome(locale)
	};
};

export const actions: Actions = {
	signOut: async (event) => {
		await getAuth().api.signOut({ headers: event.request.headers });
		return {};
	}
};
