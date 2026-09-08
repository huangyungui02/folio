import OpenAI from 'openai';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import type { Locale } from '$lib/paraglide/runtime';
import { localeNames } from '$lib/language';
import { originalMediaUrl } from '$lib/server/media';
import { refundCredit, reserveCredit } from '$lib/server/credits/service';
import { parseFolioResponse } from '$lib/server/folio/experience/response';
import { streamFolioTurn } from '$lib/server/folio/experience/engine';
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

				const messages: ChatCompletionMessageParam[] = context.messages.map(
					(message) =>
						({ role: message.role, content: message.content }) as ChatCompletionMessageParam
				);
				controller.enqueue(encoder.encode(sse({ type: 'ready', runId })));
				const response = await streamFolioTurn({
					folio,
					languageName: localeNames[language],
					messages,
					contextStates: context.contextStates,
					signal,
					onDelta: (delta) => controller.enqueue(encoder.encode(sse({ type: 'delta', delta })))
				});
				await completeFolioRunTurn(userId, runId, response.raw, response.state, userContent);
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
