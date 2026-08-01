import { redirect } from '@sveltejs/kit';
import { getLocale, localizeHref } from '$lib/paraglide/runtime';
import { getAuth } from '$lib/server/auth';
import { listFolioHistory } from '$lib/server/folio/experience/service';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, localizeHref('/?auth=sign-in'));
	return { history: await listFolioHistory(locals.user.id, getLocale()) };
};

export const actions: Actions = {
	signOut: async (event) => {
		await getAuth().api.signOut({ headers: event.request.headers });
		redirect(303, localizeHref('/'));
	}
};
