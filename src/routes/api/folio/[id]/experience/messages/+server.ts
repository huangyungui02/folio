import { error, json } from '@sveltejs/kit';
import { z } from 'zod';
import { getLocale } from '$lib/paraglide/runtime';
import {
	canAccessFolioExperience,
	continueFolioExperience
} from '$lib/server/folio/experience/service';
import { CreditsExhaustedError } from '$lib/server/credits/service';
import type { RequestHandler } from './$types';

const messageSchema = z.object({
	runId: z.uuid(),
	content: z.string().trim().min(1).max(10_000)
});

export const POST: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) error(401, 'Sign in is required.');
	const isAdmin = locals.user.role === 'admin';
	if (!(await canAccessFolioExperience(params.id, isAdmin))) error(404, 'Folio not found.');
	const body = await request.json().catch(() => null);
	const parsed = messageSchema.safeParse(body);
	if (!parsed.success) error(400, 'A run and message are required.');
	const { runId, content } = parsed.data;

	let stream: Awaited<ReturnType<typeof continueFolioExperience>>;
	try {
		stream = await continueFolioExperience({
			userId: locals.user.id,
			folioId: params.id,
			runId,
			content,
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
	if (!stream) error(404, 'Folio run not found.');
	return new Response(stream, {
		headers: {
			'content-type': 'text/event-stream; charset=utf-8',
			'cache-control': 'no-cache, no-transform',
			connection: 'keep-alive'
		}
	});
};
