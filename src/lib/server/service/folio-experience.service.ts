import { env } from '$env/dynamic/private';
import OpenAI from 'openai';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import {
	FolioStreamParser,
	parseFolioResponse
} from '$lib/server/protocol/folio-experience.protocol';
import type { PublicContentLanguage } from '$lib/server/service/folio.service';
import {
	addFolioRunMessage,
	createFolioRun,
	deleteFolioRun,
	deleteFolioRunMessage,
	getExperienceFolio,
	getFolioRun,
	getFolioRunMessages,
	touchFolioRun,
	type ExperienceFolio
} from '$lib/server/repository/folio-experience.repository';

type StreamEvent =
	| { type: 'ready'; runId: string }
	| { type: 'delta'; delta: string }
	| { type: 'options'; options: string[] }
	| { type: 'done'; runId: string; ended: boolean }
	| { type: 'error'; message: string };

const outputFormat = `# Output
Apart from the main response, end with exactly three possible user responses or choices:
\`\`\`
Main response.

<options>
<opt>First choice</opt>
<opt>Second choice</opt>
<opt>Third choice</opt>
</options>
\`\`\`

When the experience should end, do not output options. End instead with:
\`\`\`
Main response.

<end>
\`\`\``;

function systemPrompt(prompt: string, language: PublicContentLanguage) {
	const languageName = language === 'zh' ? 'Simplified Chinese' : 'English';
	return `${prompt.trim()}\n\n${outputFormat}\n\n# Language\nThe user's system language is ${languageName}. Prefer the user's input language; otherwise use the system language.`;
}

function sse(event: StreamEvent) {
	return `data: ${JSON.stringify(event)}\n\n`;
}

function publicError(language: PublicContentLanguage) {
	return language === 'zh'
		? '体验暂时无法继续，请稍后再试。'
		: 'The experience cannot continue right now. Please try again shortly.';
}

function client() {
	if (!env.DEEPSEEK_API_KEY) throw new Error('DEEPSEEK_API_KEY is not set');
	return new OpenAI({ apiKey: env.DEEPSEEK_API_KEY, baseURL: 'https://api.deepseek.com' });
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
	language: PublicContentLanguage;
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
						temperature: 0.5,
						stream: true,
						extra_body: { thinking: { type: 'disabled' } }
					},
					{ signal }
				);

				const parser = new FolioStreamParser();
				for await (const chunk of completion) {
					const delta = chunk.choices[0]?.delta.content;
					if (!delta) continue;
					const visibleDelta = parser.push(delta);
					if (visibleDelta)
						controller.enqueue(encoder.encode(sse({ type: 'delta', delta: visibleDelta })));
				}

				const response = parseFolioResponse(parser.rawContent());
				const streamedContent = parser.visibleContent();
				if (response.body.startsWith(streamedContent)) {
					const tail = response.body.slice(streamedContent.length);
					if (tail) controller.enqueue(encoder.encode(sse({ type: 'delta', delta: tail })));
				}

				await addFolioRunMessage(userId, runId, 'assistant', parser.rawContent());
				await touchFolioRun(userId, runId);
				assistantWritten = true;
				if (response.options.length)
					controller.enqueue(encoder.encode(sse({ type: 'options', options: response.options })));
				controller.enqueue(encoder.encode(sse({ type: 'done', runId, ended: response.ended })));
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
	language: PublicContentLanguage;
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
		userContent: language === 'zh' ? '开始' : 'Start',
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
	language: PublicContentLanguage;
	signal: AbortSignal;
}) {
	const [folio, run] = await Promise.all([
		getExperienceFolio(folioId, language),
		getFolioRun(userId, runId, folioId)
	]);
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
