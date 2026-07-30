import { getAuth } from '$lib/server/auth';
import { getBookmarkedCount } from '$lib/server/folio/bookmark/service';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	let bookmarkedCount = 0;
	if (locals.user) {
		bookmarkedCount = await getBookmarkedCount(locals.user.id);
	}
	return {
		bookmarkedCount
	};
};

export const actions: Actions = {
	signOut: async (event) => {
		await getAuth().api.signOut({ headers: event.request.headers });
		return {};
	}
};

