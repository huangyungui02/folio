import { error, json } from '@sveltejs/kit';
import { getLocale } from '$lib/paraglide/runtime';
import {
	canAccessFolioExperience,
	startFolioExperience
} from '$lib/server/folio/experience/service';
import { CreditsExhaustedError } from '$lib/server/credits/service';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) error(401, 'Sign in is required.');
	const isAdmin = locals.user.role === 'admin';
	if (!(await canAccessFolioExperience(params.id, isAdmin))) error(404, 'Folio not found.');
	let stream: Awaited<ReturnType<typeof startFolioExperience>>;
	try {
		stream = await startFolioExperience({
			userId: locals.user.id,
			folioId: params.id,
			language: getLocale(),
			signal: request.signal,
			includeUnpublished: isAdmin
		});
	} catch (caught) {
		if (caught instanceof CreditsExhaustedError) {
			return json({ code: 'CREDITS_EXHAUSTED', message: caught.message }, { status: 403 });
		}
		throw caught;
	}
	if (!stream) error(404, 'Folio not found.');
	return new Response(stream, {
		headers: {
			'content-type': 'text/event-stream; charset=utf-8',
			'cache-control': 'no-cache, no-transform',
			connection: 'keep-alive'
		}
	});
};
