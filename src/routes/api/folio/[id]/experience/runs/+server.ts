import { error, json } from '@sveltejs/kit';
import { getLocale } from '$lib/paraglide/runtime';
import { listFolioExperienceRuns } from '$lib/server/folio/experience/service';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) error(401, 'Sign in is required.');
	return json(await listFolioExperienceRuns(locals.user.id, params.id, getLocale()));
};
