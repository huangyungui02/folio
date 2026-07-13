import { error } from '@sveltejs/kit';
import { getLocale } from '$lib/paraglide/runtime';
import { startFolioExperience } from '$lib/server/service/folio-experience.service';
import { contentLanguageForLocale } from '$lib/server/service/folio.service';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) error(401, 'Sign in is required.');
	const stream = await startFolioExperience({
		userId: locals.user.id,
		folioId: params.id,
		language: contentLanguageForLocale(getLocale()),
		signal: request.signal
	});
	if (!stream) error(404, 'Folio not found.');
	return new Response(stream, {
		headers: {
			'content-type': 'text/event-stream; charset=utf-8',
			'cache-control': 'no-cache, no-transform',
			connection: 'keep-alive'
		}
	});
};
