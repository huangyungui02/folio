import { error, json } from '@sveltejs/kit';
import { z } from 'zod';
import { CreditsExhaustedError } from '$lib/server/credits/service';
import { SubmissionError } from '$lib/server/folio/submission/service';
import {
	startSubmissionTest,
	submissionTestRequestSchema
} from '$lib/server/folio/submission/test/service';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) error(401, 'Sign in is required.');
	if (!z.uuid().safeParse(params.id).success) error(404, 'Submission not found.');
	const parsed = submissionTestRequestSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) error(400, 'A valid test conversation is required.');

	let stream: Awaited<ReturnType<typeof startSubmissionTest>>;
	try {
		stream = await startSubmissionTest({
			userId: locals.user.id,
			submissionId: params.id,
			messages: parsed.data.messages,
			signal: request.signal
		});
	} catch (caught) {
		if (caught instanceof CreditsExhaustedError) {
			return json({ code: 'CREDITS_EXHAUSTED', message: caught.message }, { status: 403 });
		}
		if (caught instanceof SubmissionError) {
			return json(
				{ code: 'SUBMISSION_INCOMPLETE', message: caught.message },
				{ status: caught.status }
			);
		}
		throw caught;
	}
	if (!stream) error(404, 'Submission not found.');
	return new Response(stream, {
		headers: {
			'content-type': 'text/event-stream; charset=utf-8',
			'cache-control': 'no-cache, no-transform',
			connection: 'keep-alive'
		}
	});
};
