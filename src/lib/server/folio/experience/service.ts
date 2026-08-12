import { env } from '$env/dynamic/private';
import OpenAI from 'openai';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import type { Locale } from '$lib/paraglide/runtime';
import { localeNames } from '$lib/language';
import { originalMediaUrl } from '$lib/server/media';
import { FOLIO_METADATA_OPEN_TAG, parseFolioResponse } from '$lib/server/folio/experience/response';
import {
	addAssistantFolioRunMessage,
	addUserFolioRunMessageWithContext,
	createFolioRun,
	deleteFolioRun,
	deleteFolioRunMessage,
	folioExperienceExists,
	getExperienceFolio,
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

const outputFormat = `# 输出格式
每次输出都必须包含正文和 JSON metadata 两部分。
正文不超过300字。正文结束后，输出一个 <metadata> 标签，将合法 JSON 对象完整放在标签内，并以 </metadata> 闭合。结束后不得输出任何其他内容。
JSON 必须包含：
* options：三个用户可能做出的回应或选择，用于进一步交互
* state：简短的当前状态的一句话概括，用于辅助上下文理解和前端显示

## 输出示例
这是一段纯文本正文内容。

<metadata>
{
  "options": [
    "选项1",
    "选项2",
    "选项3"
  ],
  "state": "当前状态的一句话概括"
}
</metadata>
`;

const publicErrors: Record<Locale, string> = {
	en: 'The experience cannot continue right now. Please try again shortly.',
	'zh-Hans': '体验暂时无法继续，请稍后再试。',
	'zh-Hant': '體驗暫時無法繼續，請稍後再試。',
	ja: '現在、体験を続けることができません。しばらくしてからもう一度お試しください。',
	ko: '현재 체험을 계속할 수 없습니다. 잠시 후 다시 시도해 주세요.',
	de: 'Das Erlebnis kann derzeit nicht fortgesetzt werden. Bitte versuche es gleich noch einmal.',
	fr: 'L’expérience ne peut pas continuer pour le moment. Veuillez réessayer dans quelques instants.'
};

function contextSummary(states: string[]) {
	if (states.length === 0) return '';
	return `\n\n# 历史状态摘要
以下是更早对话的状态，已按发生顺序排列。
${states.map((state, index) => `${index + 1}. ${state}`).join('\n')}`;
}

function systemPrompt(prompt: string, language: Locale, contextStates: string[]) {
	const languageName = localeNames[language];
	return `${prompt.trim()}\n\n${outputFormat}\n\n# 语言\n请全程使用${languageName}进行交互${contextSummary(contextStates)}`;
}

function sse(event: StreamEvent) {
	return `data: ${JSON.stringify(event)}\n\n`;
}

function publicError(language: Locale) {
	return publicErrors[language];
}

function client() {
	if (!env.DEEPSEEK_API_KEY) throw new Error('DEEPSEEK_API_KEY is not set');
	return new OpenAI({ apiKey: env.DEEPSEEK_API_KEY, baseURL: 'https://api.deepseek.com' });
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
		coverUrl: originalMediaUrl(run.coverImage),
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
			backgroundUrl: folio.backgroundUrl,
			bgmUrl: folio.bgmUrl,
			opening: folio.opening
				? {
						content: folio.opening.content,
						options: folio.opening.options
					}
				: null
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
			let assistantWritten = false;
			let userMessageId: string | null = null;
			try {
				let contextStates: string[] = [];
				let history: { role: 'user' | 'assistant'; content: string }[] = [];
				if (userContent) {
					const context = await addUserFolioRunMessageWithContext(userId, runId, userContent);
					userMessageId = context.userMessageId;
					contextStates = context.contextStates;
					history = context.messages;
				}

				const messages: ChatCompletionMessageParam[] = [
					{ role: 'system', content: systemPrompt(folio.prompt, language, contextStates) },
					...history.map(
						(message) =>
							({ role: message.role, content: message.content }) as ChatCompletionMessageParam
					)
				];
				controller.enqueue(encoder.encode(sse({ type: 'ready', runId })));

				const completion = await client().chat.completions.create(
					{
						model: 'deepseek-v4-flash',
						messages,
						temperature: 0.5,
						top_p: 0.8,
						stream: true,
						extra_body: { thinking: { type: 'disabled' } }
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
				let response: ReturnType<typeof parseFolioResponse>;
				try {
					response = parseFolioResponse(rawContent);
				} catch (error) {
					console.error('Failed to parse Folio model response', { error, rawContent });
					throw error;
				}
				await addAssistantFolioRunMessage(userId, runId, rawContent, response.state);
				assistantWritten = true;
				controller.enqueue(encoder.encode(sse({ type: 'options', options: response.options })));
				controller.enqueue(encoder.encode(sse({ type: 'done', runId })));
			} catch (error) {
				if (!assistantWritten && userMessageId) {
					await deleteFolioRunMessage(userId, runId, userMessageId);
				}
				if (deleteRunOnFailure && !assistantWritten) await deleteFolioRun(userId, runId);
				if (!signal.aborted) {
					console.error('Folio experience failed', error);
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
	content,
	signal,
	includeUnpublished = false
}: {
	userId: string;
	folioId: string;
	language: Locale;
	content?: string;
	signal: AbortSignal;
	includeUnpublished?: boolean;
}) {
	const folio = await getExperienceFolio(folioId, language, includeUnpublished);
	if (!folio) return null;
	if (folio.opening && !content) return null;
	const run = await createFolioRun(userId, folio);
	return streamReply({
		userId,
		runId: run.id,
		folio,
		language,
		userContent: content,
		deleteRunOnFailure: true,
		signal
	});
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
