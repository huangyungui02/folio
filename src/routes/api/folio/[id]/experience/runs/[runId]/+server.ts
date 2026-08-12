import { error, json } from '@sveltejs/kit';
import { getSavedFolioExperience } from '$lib/server/folio/experience/service';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) error(401, 'Sign in is required.');
	const run = await getSavedFolioExperience(
		locals.user.id,
		params.id,
		params.runId,
		locals.user.role === 'admin'
	);
	if (!run) error(404, 'Folio run not found.');
	return json(run);
};
