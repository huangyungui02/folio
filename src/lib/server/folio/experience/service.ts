import { env } from '$env/dynamic/private';
import OpenAI from 'openai';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import type { Locale } from '$lib/paraglide/runtime';
import { localeNames } from '$lib/language';
import { parseFolioResponseMetadata } from '$lib/server/folio/experience/protocol';
import {
	addAssistantFolioRunMessage,
	addFolioRunMessage,
	createFolioRun,
	deleteFolioRun,
	deleteFolioRunMessage,
	getExperienceFolio,
	getLatestFolioRunWithMessages,
	getFolioRun,
	getFolioRunMessages,
	getFolioRuns,
	getFolioRunWithMessages,
	type ExperienceFolio
} from '$lib/server/folio/experience/repository';

type StreamEvent =
	| { type: 'ready'; runId: string }
	| { type: 'delta'; delta: string }
	| { type: 'options'; options: string[] }
	| { type: 'done'; runId: string; ended: boolean }
	| { type: 'error'; message: string };

const outputFormat = `# 输出格式
输出包含正文和metadata两部分，metadata包含options（三个用户可能做出的回应或选择，用于进一步交互），state（简短的当前状态的一句话概括，用于辅助上下文理解），输出示例为：
\`\`\`
这是一段正文的内容。

<metadata>
<options>
<opt>选项1</opt>
<opt>选项2</opt>
<opt>选项3</opt>
</options>
<state>当前状态的一句话概括</state>
</metadata>
\`\`\`
**特别**：当你觉得可以结局时，则不用再输出metadata。
`;

const startMessages: Record<Locale, string> = {
	en: 'Start',
	'zh-Hans': '开始',
	'zh-Hant': '開始',
	ja: '開始',
	ko: '시작',
	de: 'Start',
	fr: 'Commencer'
};

const publicErrors: Record<Locale, string> = {
	en: 'The experience cannot continue right now. Please try again shortly.',
	'zh-Hans': '体验暂时无法继续，请稍后再试。',
	'zh-Hant': '體驗暫時無法繼續，請稍後再試。',
	ja: '現在、体験を続けることができません。しばらくしてからもう一度お試しください。',
	ko: '현재 체험을 계속할 수 없습니다. 잠시 후 다시 시도해 주세요.',
	de: 'Das Erlebnis kann derzeit nicht fortgesetzt werden. Bitte versuche es gleich noch einmal.',
	fr: 'L’expérience ne peut pas continuer pour le moment. Veuillez réessayer dans quelques instants.'
};

function systemPrompt(prompt: string, language: Locale) {
	const languageName = localeNames[language];
	return `${prompt.trim()}\n\n${outputFormat}\n\n# 语言\n请全程使用${languageName}进行交互`;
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
		turnCount: run.turnCount
	}));
}

function serializeFolioRun(run: NonNullable<Awaited<ReturnType<typeof getFolioRunWithMessages>>>) {
	const lastAssistantMessage = run.messages.findLast((message) => message.role === 'assistant');
	const metadata = parseFolioResponseMetadata(lastAssistantMessage?.content ?? '');
	return {
		id: run.id,
		messages: run.messages.map((message) => ({
			id: message.id,
			role: message.role as 'user' | 'assistant',
			content: message.content
		})),
		...metadata
	};
}

export async function getSavedFolioExperience(userId: string, folioId: string, runId: string) {
	const run = await getFolioRunWithMessages(userId, runId, folioId);
	return run ? serializeFolioRun(run) : null;
}

export async function listFolioExperienceRuns(userId: string, folioId: string) {
	return summarizeRuns(await getFolioRuns(userId, folioId));
}

export async function getFolioExperiencePage(userId: string, folioId: string, language: Locale) {
	const [folio, currentRun] = await Promise.all([
		getExperienceFolio(folioId, language),
		getLatestFolioRunWithMessages(userId, folioId)
	]);
	if (!folio) return null;
	return {
		folio: { id: folio.id, title: folio.title },
		current: currentRun ? serializeFolioRun(currentRun) : null
	};
}

async function streamReply({
	userId,
	runId,
	folio,
	language,
	userContent,
	persistUserMessage,
	deleteRunOnFailure,
	signal
}: {
	userId: string;
	runId: string;
	folio: ExperienceFolio;
	language: Locale;
	userContent: string;
	persistUserMessage: boolean;
	deleteRunOnFailure: boolean;
	signal: AbortSignal;
}) {
	const encoder = new TextEncoder();
	return new ReadableStream<Uint8Array>({
		async start(controller) {
			let assistantWritten = false;
			let userMessageId: string | null = null;
			try {
				const history = await getFolioRunMessages(userId, runId);
				if (persistUserMessage) {
					const message = await addFolioRunMessage(userId, runId, 'user', userContent);
					userMessageId = message.id;
				}

				const messages: ChatCompletionMessageParam[] = [
					{ role: 'system', content: systemPrompt(folio.prompt, language) },
					...(persistUserMessage
						? ([
								{ role: 'user', content: startMessages[language] }
							] satisfies ChatCompletionMessageParam[])
						: []),
					...history.map(
						(message) =>
							({ role: message.role, content: message.content }) as ChatCompletionMessageParam
					),
					{ role: 'user', content: userContent }
				];
				controller.enqueue(encoder.encode(sse({ type: 'ready', runId })));

				const completion = await client().chat.completions.create(
					{
						model: 'deepseek-v4-flash',
						messages,
						temperature: 0.8,
						top_p: 0.9,
						stream: true,
						extra_body: { thinking: { type: 'disabled' } }
					},
					{ signal }
				);

				const rawChunks: string[] = [];
				for await (const chunk of completion) {
					const delta = chunk.choices[0]?.delta.content;
					if (!delta) continue;
					rawChunks.push(delta);
					controller.enqueue(encoder.encode(sse({ type: 'delta', delta })));
				}

				const rawContent = rawChunks.join('');
				await addAssistantFolioRunMessage(userId, runId, rawContent);
				assistantWritten = true;
				const metadata = parseFolioResponseMetadata(rawContent);
				controller.enqueue(encoder.encode(sse({ type: 'options', options: metadata.options })));
				controller.enqueue(encoder.encode(sse({ type: 'done', runId, ended: metadata.ended })));
			} catch (error) {
				if (!signal.aborted) {
					console.error('Folio experience failed', error);
					controller.enqueue(
						encoder.encode(sse({ type: 'error', message: publicError(language) }))
					);
				}
			} finally {
				if (!assistantWritten && userMessageId) {
					await deleteFolioRunMessage(userId, runId, userMessageId);
				}
				if (deleteRunOnFailure && !assistantWritten) await deleteFolioRun(userId, runId);
				controller.close();
			}
		}
	});
}

export async function startFolioExperience({
	userId,
	folioId,
	language,
	signal
}: {
	userId: string;
	folioId: string;
	language: Locale;
	signal: AbortSignal;
}) {
	const folio = await getExperienceFolio(folioId, language);
	if (!folio) return null;
	const run = await createFolioRun(userId, folio);
	return streamReply({
		userId,
		runId: run.id,
		folio,
		language,
		userContent: startMessages[language],
		persistUserMessage: false,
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
	signal
}: {
	userId: string;
	folioId: string;
	runId: string;
	content: string;
	language: Locale;
	signal: AbortSignal;
}) {
	const folio = await getExperienceFolio(folioId, language);
	const run = await getFolioRun(userId, runId, folioId);
	if (!folio || !run) return null;
	return streamReply({
		userId,
		runId,
		folio,
		language,
		userContent: content,
		persistUserMessage: true,
		deleteRunOnFailure: false,
		signal
	});
}
