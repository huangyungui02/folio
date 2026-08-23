import type { LayoutServerLoad } from './$types';
import { userAvatarUrl } from '$lib/server/media';

export const load: LayoutServerLoad = ({ locals }) => ({
	user: locals.user ? { ...locals.user, image: userAvatarUrl(locals.user.image) } : null
});
