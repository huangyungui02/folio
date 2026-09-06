import { error } from '@sveltejs/kit';
import { getLocale } from '$lib/paraglide/runtime';
import { setBookmarkAction } from '$lib/server/folio/bookmark/action';
import { getFolioBookmarkStatus } from '$lib/server/folio/bookmark/service';
import { getFolioDetail } from '$lib/server/folio/service';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const folio = await getFolioDetail(
		params.id,
		getLocale(),
		locals.user?.role === 'admin',
		locals.user?.id
	);
	if (!folio) error(404, 'Folio not found');

	return {
		folio: {
			...folio,
			isBookmarked: locals.user ? await getFolioBookmarkStatus(locals.user.id, folio.id) : false
		}
	};
};

export const actions: Actions = {
	setBookmark: setBookmarkAction
};
