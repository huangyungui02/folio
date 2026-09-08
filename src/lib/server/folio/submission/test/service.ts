import { z } from 'zod';
import { m } from '$lib/paraglide/messages';
import { localeNames } from '$lib/language';
import { refundCredit, reserveCredit } from '$lib/server/credits/service';
import { streamFolioTurn } from '$lib/server/folio/experience/engine';
import { parseFolioResponse } from '$lib/server/folio/experience/response';
import { getSubmissionTestDefinition, SUBMISSION_TEST_CONFIG } from '../service';

type SubmissionTestStreamEvent =
	| { type: 'delta'; delta: string }
	| { type: 'result'; raw: string; options: string[] }
	| { type: 'done' }
	| { type: 'error'; message: string };

const messageSchema = z.object({
	role: z.enum(['user', 'assistant']),
	content: z.string().trim().min(1).max(50_000)
});

export const submissionTestRequestSchema = z
	.object({
		messages: z
			.array(messageSchema)
			.min(1)
			.max(SUBMISSION_TEST_CONFIG.maxTurns * 2 - 1)
	})
	.superRefine(({ messages }, context) => {
		if (
			messages[0]?.role !== 'user' ||
			messages[0]?.content !== SUBMISSION_TEST_CONFIG.initialMessage
		) {
			context.addIssue({ code: 'custom', message: 'The initial message is invalid.' });
		}
		for (let index = 0; index < messages.length; index += 1) {
			const expectedRole = index % 2 === 0 ? 'user' : 'assistant';
			if (messages[index]?.role !== expectedRole) {
				context.addIssue({ code: 'custom', message: 'Messages must alternate roles.' });
				break;
			}
			if (messages[index]?.role === 'user' && messages[index].content.length > 10_000) {
				context.addIssue({ code: 'custom', message: 'User messages are too long.' });
			}
			if (messages[index]?.role === 'assistant') {
				try {
					parseFolioResponse(messages[index].content);
				} catch {
					context.addIssue({ code: 'custom', message: 'Assistant history is invalid.' });
				}
			}
		}
		if (messages.at(-1)?.role !== 'user') {
			context.addIssue({ code: 'custom', message: 'The final message must be from the user.' });
		}
	});

function sse(event: SubmissionTestStreamEvent) {
	return `data: ${JSON.stringify(event)}\n\n`;
}

function logRefundError(error: unknown, userId: string, submissionId: string) {
	console.error({
		message: 'Submission test credit refund failed',
		userId,
		submissionId,
		error: error instanceof Error ? { name: error.name, message: error.message } : error
	});
}

export async function startSubmissionTest({
	userId,
	submissionId,
	messages,
	signal
}: {
	userId: string;
	submissionId: string;
	messages: z.infer<typeof submissionTestRequestSchema>['messages'];
	signal: AbortSignal;
}) {
	const definition = await getSubmissionTestDefinition(userId, submissionId);
	if (!definition) return null;
	await reserveCredit(userId);
	const encoder = new TextEncoder();
	const failureMessage = m.submission_test_failed();
	return new ReadableStream<Uint8Array>({
		async start(controller) {
			let completed = false;
			try {
				const response = await streamFolioTurn({
					folio: definition.folio,
					languageName: localeNames[definition.language],
					messages,
					signal,
					onDelta: (delta) => controller.enqueue(encoder.encode(sse({ type: 'delta', delta })))
				});
				controller.enqueue(
					encoder.encode(sse({ type: 'result', raw: response.raw, options: response.options }))
				);
				controller.enqueue(encoder.encode(sse({ type: 'done' })));
				completed = true;
			} catch (error) {
				if (!signal.aborted) {
					console.error({
						message: 'Submission test generation failed',
						submissionId,
						error: error instanceof Error ? { name: error.name, message: error.message } : error
					});
					controller.enqueue(encoder.encode(sse({ type: 'error', message: failureMessage })));
				}
			} finally {
				if (!completed) {
					try {
						await refundCredit(userId);
					} catch (error) {
						logRefundError(error, userId, submissionId);
					}
				}
				controller.close();
			}
		}
	});
}
