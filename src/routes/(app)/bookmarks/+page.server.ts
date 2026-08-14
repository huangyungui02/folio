import { redirect } from '@sveltejs/kit';
import { getLocale, localizeHref } from '$lib/paraglide/runtime';
import { getAuth } from '$lib/server/auth';
import { setBookmarkAction } from '$lib/server/folio/bookmark/action';
import { getBookmarkedFolios } from '$lib/server/folio/bookmark/service';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, localizeHref('/?auth=sign-in'));

	const folios = await getBookmarkedFolios(locals.user.id, getLocale());
	return {
		folios: folios.map((folio) => ({ ...folio, isBookmarked: true }))
	};
};

export const actions: Actions = {
	setBookmark: setBookmarkAction,
	signOut: async (event) => {
		await getAuth().api.signOut({ headers: event.request.headers });
		redirect(303, localizeHref('/'));
	}
};
