import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { getLocale } from '$lib/paraglide/runtime';
import { continueFolioExperience } from '$lib/server/service/folio-experience.service';
import type { RequestHandler } from './$types';

const messageSchema = z.object({
	runId: z.uuid(),
	content: z.string().trim().min(1).max(10_000)
});

export const POST: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) error(401, 'Sign in is required.');
	const body = await request.json().catch(() => null);
	const parsed = messageSchema.safeParse(body);
	if (!parsed.success) error(400, 'A run and message are required.');
	const { runId, content } = parsed.data;

	const stream = await continueFolioExperience({
		userId: locals.user.id,
		folioId: params.id,
		runId,
		content,
		language: getLocale(),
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
