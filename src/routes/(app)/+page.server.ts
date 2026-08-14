import { getLocale } from '$lib/paraglide/runtime';
import { getAuth } from '$lib/server/auth';
import { setBookmarkAction } from '$lib/server/folio/bookmark/action';
import { getBookmarkedFolioIds } from '$lib/server/folio/bookmark/service';
import { getPublicHome } from '$lib/server/folio/service';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const locale = getLocale();
	const content = await getPublicHome(locale);
	const bookmarkedFolioIds = locals.user
		? await getBookmarkedFolioIds(
				locals.user.id,
				content.folios.map((folio) => folio.id)
			)
		: new Set<string>();

	return {
		content: {
			...content,
			folios: content.folios.map((folio) => ({
				...folio,
				isBookmarked: bookmarkedFolioIds.has(folio.id)
			}))
		}
	};
};

export const actions: Actions = {
	setBookmark: setBookmarkAction,
	signOut: async (event) => {
		await getAuth().api.signOut({ headers: event.request.headers });
		return {};
	}
};
