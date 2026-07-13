import { error } from '@sveltejs/kit';
import { getLocale } from '$lib/paraglide/runtime';
import { continueFolioExperience } from '$lib/server/service/folio-experience.service';
import { contentLanguageForLocale } from '$lib/server/service/folio.service';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) error(401, 'Sign in is required.');
	const body = (await request.json().catch(() => null)) as {
		runId?: unknown;
		content?: unknown;
	} | null;
	const runId = typeof body?.runId === 'string' ? body.runId : '';
	const content = typeof body?.content === 'string' ? body.content.trim() : '';
	if (!runId || !content) error(400, 'A run and message are required.');

	const stream = await continueFolioExperience({
		userId: locals.user.id,
		folioId: params.id,
		runId,
		content,
		language: contentLanguageForLocale(getLocale()),
		signal: request.signal
	});
	if (!stream) error(404, 'Folio run not found.');
	return new Response(stream, {
		headers: {
			'content-type': 'text/event-stream; charset=utf-8',
			'cache-control': 'no-cache, no-transform',
			connection: 'keep-alive'
		}
	});
};
