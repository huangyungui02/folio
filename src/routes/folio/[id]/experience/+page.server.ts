import { error, redirect } from '@sveltejs/kit';
import { getLocale, localizeHref } from '$lib/paraglide/runtime';
import {
	canAccessFolioExperience,
	getFolioExperiencePage
} from '$lib/server/folio/experience/service';
import { getAccessStatus } from '$lib/server/access/service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	if (!locals.user) {
		if (!(await canAccessFolioExperience(params.id))) error(404, 'Folio not found.');
		redirect(303, localizeHref('/'));
	}
	const isAdmin = locals.user.role === 'admin';
	const experience = await getFolioExperiencePage(
		locals.user.id,
		params.id,
		getLocale(),
		url.searchParams.get('run') ?? undefined,
		isAdmin
	);
	if (!experience) error(404, 'Folio not found.');
	const access = getAccessStatus(locals.user.accessExpiresAt);
	return {
		...experience,
		access: {
			active: isAdmin || access.active,
			accessExpiresAt: access.accessExpiresAt?.toISOString() ?? ''
		}
	};
};
