import { error, json } from '@sveltejs/kit';
import { listFolioExperienceRuns } from '$lib/server/folio/experience/service';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) error(401, 'Sign in is required.');
	const runs = await listFolioExperienceRuns(
		locals.user.id,
		params.id,
		locals.user.role === 'admin'
	);
	if (!runs) error(404, 'Folio not found.');
	return json(runs);
};
