import { env } from '$env/dynamic/private';
import OpenAI from 'openai';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import type { Locale } from '$lib/paraglide/runtime';
import { localeNames } from '$lib/language';
import { originalMediaUrl } from '$lib/server/media';
import { refundCredit, reserveCredit } from '$lib/server/credits/service';
import { FOLIO_METADATA_OPEN_TAG, parseFolioResponse } from '$lib/server/folio/experience/response';
import { buildFolioMessages } from '$lib/server/folio/experience/engine';
import {
	completeFolioRunTurn,
	createFolioRun,
	deleteFolioRun,
	folioExperienceExists,
	getExperienceFolio,
	getFolioRunContext,
	getLatestFolioRunWithMessages,
	getLatestFolioRunsByFolio,
	getFolioRun,
	getFolioRuns,
	getFolioRunWithMessages,
	type ExperienceFolio
} from '$lib/server/folio/experience/repository';

type StreamEvent =
	| { type: 'ready'; runId: string }
	| { type: 'delta'; delta: string }
	| { type: 'options'; options: string[] }
	| { type: 'done'; runId: string }
	| { type: 'error'; message: string };

function createFolioResponseStreamFilter() {
	let buffer = '';
	let done = false;
	return {
		push(chunk: string) {
			if (done) return '';
			buffer += chunk;
			const index = buffer.indexOf(FOLIO_METADATA_OPEN_TAG);
			if (index >= 0) {
				done = true;
				return buffer.slice(0, index);
			}
			if (buffer.length < FOLIO_METADATA_OPEN_TAG.length) return '';
			const visible = buffer.slice(0, 1 - FOLIO_METADATA_OPEN_TAG.length);
			buffer = buffer.slice(1 - FOLIO_METADATA_OPEN_TAG.length);
			return visible;
		},
		finish: () => (done ? '' : buffer)
	};
}

const publicErrors: Record<Locale, string> = {
	en: 'The experience cannot continue right now. Please try again shortly.',
	'zh-CN': '体验暂时无法继续，请稍后再试。',
	'zh-TW': '體驗暫時無法繼續，請稍後再試。',
	ja: '現在、体験を続けることができません。しばらくしてからもう一度お試しください。',
	ko: '현재 체험을 계속할 수 없습니다. 잠시 후 다시 시도해 주세요.',
	de: 'Das Erlebnis kann derzeit nicht fortgesetzt werden. Bitte versuche es gleich noch einmal.',
	fr: 'L’expérience ne peut pas continuer pour le moment. Veuillez réessayer dans quelques instants.'
};

const initialUserMessage = '开始';

function sse(event: StreamEvent) {
	return `data: ${JSON.stringify(event)}\n\n`;
}

function publicError(language: Locale) {
	return publicErrors[language];
}

function logExperienceError(error: unknown) {
	if (error instanceof OpenAI.APIError) {
		console.error({
			message: 'Folio model request failed',
			status: error.status,
			requestId: error.requestID,
			sdkMessage: error.message,
			error: error.error ?? null
		});
		return;
	}

	console.error({
		message: 'Folio experience failed',
		error:
			error instanceof Error
				? { name: error.name, message: error.message, stack: error.stack }
				: error
	});
}

function logCreditRefundError(
	error: unknown,
	context: { userId: string; folioId: string; runId?: string }
) {
	console.error({
		message: 'Folio AI credit refund failed',
		...context,
		error:
			error instanceof Error
				? { name: error.name, message: error.message, stack: error.stack }
				: error
	});
}

function aiClient() {
	const baseURL = env.AI_BASE_URL?.trim();
	const apiKey = env.AI_API_KEY?.trim();
	const model = env.AI_MODEL?.trim();
	if (!baseURL) throw new Error('AI_BASE_URL is not set');
	if (!apiKey) throw new Error('AI_API_KEY is not set');
	if (!model) throw new Error('AI_MODEL is not set');

	return {
		client: new OpenAI({ apiKey, baseURL }),
		model
	};
}

function summarizeRuns(runs: Awaited<ReturnType<typeof getFolioRuns>>) {
	return runs.map((run) => ({
		id: run.id,
		updatedAt: run.updatedAt.toISOString(),
		turnCount: run.turnCount ?? 0,
		state: run.state
	}));
}

function serializeFolioRun(run: NonNullable<Awaited<ReturnType<typeof getFolioRunWithMessages>>>) {
	const lastAssistantMessage = run.messages.findLast((message) => message.role === 'assistant');
	return {
		id: run.id,
		messages: run.messages.map((message) => ({
			id: message.id,
			role: message.role as 'user' | 'assistant',
			content:
				message.role === 'assistant' ? parseFolioResponse(message.content).content : message.content
		})),
		options: lastAssistantMessage ? parseFolioResponse(lastAssistantMessage.content).options : []
	};
}

export function canAccessFolioExperience(folioId: string, includeUnpublished = false) {
	return folioExperienceExists(folioId, includeUnpublished);
}

export async function getSavedFolioExperience(
	userId: string,
	folioId: string,
	runId: string,
	includeUnpublished = false
) {
	if (!(await folioExperienceExists(folioId, includeUnpublished))) return null;
	const run = await getFolioRunWithMessages(userId, runId, folioId);
	return run ? serializeFolioRun(run) : null;
}

export async function listFolioExperienceRuns(
	userId: string,
	folioId: string,
	includeUnpublished = false
) {
	if (!(await folioExperienceExists(folioId, includeUnpublished))) return null;
	return summarizeRuns(await getFolioRuns(userId, folioId));
}

export async function listFolioHistory(userId: string, language: Locale) {
	const runs = await getLatestFolioRunsByFolio(userId, language);
	return runs.map((run) => ({
		id: run.id,
		folioId: run.folioId,
		title: run.title,
		coverUrl: originalMediaUrl(run.imageLandscape),
		updatedAt: run.updatedAt.toISOString(),
		turnCount: run.turnCount ?? 0,
		state: run.state
	}));
}

export async function getFolioExperiencePage(
	userId: string,
	folioId: string,
	language: Locale,
	runId?: string,
	includeUnpublished = false
) {
	const [folio, currentRun] = await Promise.all([
		getExperienceFolio(folioId, language, includeUnpublished),
		runId
			? getFolioRunWithMessages(userId, runId, folioId)
			: getLatestFolioRunWithMessages(userId, folioId)
	]);
	if (!folio) return null;
	return {
		folio: {
			id: folio.id,
			title: folio.title,
			imageLandscapeUrl: folio.imageLandscapeUrl,
			imagePortraitUrl: folio.imagePortraitUrl,
			bgmUrl: folio.bgmUrl
		},
		current: currentRun ? serializeFolioRun(currentRun) : null
	};
}

async function streamReply({
	userId,
	runId,
	folio,
	language,
	userContent,
	deleteRunOnFailure,
	signal
}: {
	userId: string;
	runId: string;
	folio: ExperienceFolio;
	language: Locale;
	userContent?: string;
	deleteRunOnFailure: boolean;
	signal: AbortSignal;
}) {
	const encoder = new TextEncoder();
	return new ReadableStream<Uint8Array>({
		async start(controller) {
			let turnWritten = false;
			try {
				const context = await getFolioRunContext(userId, runId, userContent ?? initialUserMessage);

				const messages: ChatCompletionMessageParam[] = buildFolioMessages(
					folio,
					localeNames[language],
					context.messages.map(
						(message) =>
							({ role: message.role, content: message.content }) as ChatCompletionMessageParam
					),
					context.contextStates
				);
				controller.enqueue(encoder.encode(sse({ type: 'ready', runId })));

				const ai = aiClient();
				const completion = await ai.client.chat.completions.create(
					{
						model: ai.model,
						messages,
						stream: true,
						reasoning_effort: 'minimal'
					},
					{ signal }
				);

				const rawChunks: string[] = [];
				const streamFilter = createFolioResponseStreamFilter();
				for await (const chunk of completion) {
					const delta = chunk.choices[0]?.delta.content;
					if (!delta) continue;
					rawChunks.push(delta);
					const visibleDelta = streamFilter.push(delta);
					if (visibleDelta) {
						controller.enqueue(encoder.encode(sse({ type: 'delta', delta: visibleDelta })));
					}
				}
				const finalVisibleDelta = streamFilter.finish();
				if (finalVisibleDelta) {
					controller.enqueue(encoder.encode(sse({ type: 'delta', delta: finalVisibleDelta })));
				}

				const rawContent = rawChunks.join('');
				const response = parseFolioResponse(rawContent);
				await completeFolioRunTurn(userId, runId, rawContent, response.state, userContent);
				turnWritten = true;
				controller.enqueue(encoder.encode(sse({ type: 'options', options: response.options })));
				controller.enqueue(encoder.encode(sse({ type: 'done', runId })));
			} catch (error) {
				if (!signal.aborted) {
					logExperienceError(error);
				}
				if (!turnWritten) {
					try {
						await refundCredit(userId);
					} catch (refundError) {
						logCreditRefundError(refundError, { userId, folioId: folio.id, runId });
					}
				}
				if (deleteRunOnFailure && !turnWritten) {
					await deleteFolioRun(userId, runId).catch((cleanupError) =>
						console.error(
							`Failed to clean up Folio run: ${cleanupError instanceof Error ? cleanupError.message : String(cleanupError)}`
						)
					);
				}
				if (!signal.aborted) {
					controller.enqueue(
						encoder.encode(sse({ type: 'error', message: publicError(language) }))
					);
				}
			} finally {
				controller.close();
			}
		}
	});
}

export async function startFolioExperience({
	userId,
	folioId,
	language,
	signal,
	includeUnpublished = false
}: {
	userId: string;
	folioId: string;
	language: Locale;
	signal: AbortSignal;
	includeUnpublished?: boolean;
}) {
	const folio = await getExperienceFolio(folioId, language, includeUnpublished);
	if (!folio) return null;
	await reserveCredit(userId);
	try {
		const run = await createFolioRun(userId, folio);
		if (!run) throw new Error('Folio run could not be created.');
		const stream = await streamReply({
			userId,
			runId: run.id,
			folio,
			language,
			deleteRunOnFailure: true,
			signal
		});
		return stream;
	} catch (error) {
		try {
			await refundCredit(userId);
		} catch (refundError) {
			logCreditRefundError(refundError, { userId, folioId });
		}
		throw error;
	}
}

export async function continueFolioExperience({
	userId,
	folioId,
	runId,
	content,
	language,
	signal,
	includeUnpublished = false
}: {
	userId: string;
	folioId: string;
	runId: string;
	content: string;
	language: Locale;
	signal: AbortSignal;
	includeUnpublished?: boolean;
}) {
	const folio = await getExperienceFolio(folioId, language, includeUnpublished);
	const run = await getFolioRun(userId, runId, folioId);
	if (!folio || !run) return null;
	await reserveCredit(userId);
	return streamReply({
		userId,
		runId,
		folio,
		language,
		userContent: content,
		deleteRunOnFailure: false,
		signal
	});
}
