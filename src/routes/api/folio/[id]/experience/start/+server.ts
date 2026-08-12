import { error, json } from '@sveltejs/kit';
import { z } from 'zod';
import { getLocale } from '$lib/paraglide/runtime';
import {
	canAccessFolioExperience,
	startFolioExperience
} from '$lib/server/folio/experience/service';
import { getAccessStatus } from '$lib/server/access/service';
import type { RequestHandler } from './$types';

const startSchema = z.object({ content: z.string().trim().min(1).max(10_000).optional() });

export const POST: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) error(401, 'Sign in is required.');
	const isAdmin = locals.user.role === 'admin';
	if (!(await canAccessFolioExperience(params.id, isAdmin))) error(404, 'Folio not found.');
	if (!isAdmin && !getAccessStatus(locals.user.accessExpiresAt).active) {
		return json(
			{ code: 'ACCESS_EXPIRED', message: 'Your Folio access has expired.' },
			{ status: 403 }
		);
	}
	const body = await request.json().catch(() => ({}));
	const parsed = startSchema.safeParse(body);
	if (!parsed.success) error(400, 'The opening response is invalid.');
	const stream = await startFolioExperience({
		userId: locals.user.id,
		folioId: params.id,
		language: getLocale(),
		content: parsed.data.content,
		signal: request.signal,
		includeUnpublished: isAdmin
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
