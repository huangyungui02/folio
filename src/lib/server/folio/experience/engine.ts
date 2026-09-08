import { env } from '$env/dynamic/private';
import OpenAI from 'openai';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import { createFolioResponseStreamFilter, parseFolioResponse } from './response';

export type FolioExperienceDefinition = {
	title: string;
	subtitle: string | null;
	introduction: string | null;
	instructions: string;
};

const outputSection = `# Output
每次输出都必须包含正文和 JSON metadata 两部分。
正文不超过300字。正文结束后，输出一个 <metadata> 标签，将合法 JSON 对象完整放在标签内，并以 </metadata> 闭合。结束后不得输出任何其他内容。
JSON 必须包含：
* options：三个用户可能做出的回应或选择，用于进一步交互
* state：简短的当前状态的一句话概括，用于辅助上下文理解和前端显示

## Output Example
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
</metadata>`;

const rulesSection = `# Rules
* 让用户参与体验的展开，而不是单向地向用户讲述内容。根据当前体验选择自然的交互方式推进，并为用户留下真实的思考、选择与回应空间。
* 整体节奏自然流畅，保持沉浸感与交互感。
* 不预设固定结局，让体验根据用户的交互自然发展。`;

export function buildFolioSystemPrompt(
	folio: FolioExperienceDefinition,
	languageName: string,
	contextStates: string[] = []
) {
	const sections = [
		'# Task\n进行以下沉浸式交互式体验。',
		`# Experience\n## Title\n${folio.title}\n\n## Subtitle\n${folio.subtitle ?? ''}\n\n## Introduction\n${folio.introduction ?? ''}`
	];
	sections.push(`# Instructions\n${folio.instructions}`);
	sections.push(rulesSection, outputSection, `# Language\n请全程使用${languageName}进行交互`);
	if (contextStates.length) {
		sections.push(`# Context\n以下是更早对话的状态，已按发生顺序排列。
${contextStates.map((state, index) => `${index + 1}. ${state}`).join('\n')}`);
	}
	return sections.join('\n\n');
}

export function buildFolioMessages(
	folio: FolioExperienceDefinition,
	languageName: string,
	messages: ChatCompletionMessageParam[],
	contextStates: string[] = []
): ChatCompletionMessageParam[] {
	return [
		{ role: 'system', content: buildFolioSystemPrompt(folio, languageName, contextStates) },
		...messages
	];
}

export async function generateFolioTurn({
	client,
	model,
	folio,
	languageName,
	messages,
	signal
}: {
	client: OpenAI;
	model: string;
	folio: FolioExperienceDefinition;
	languageName: string;
	messages: ChatCompletionMessageParam[];
	signal?: AbortSignal;
}) {
	const completion = await client.chat.completions.create(
		{
			model,
			messages: buildFolioMessages(folio, languageName, messages),
			reasoning_effort: 'minimal'
		},
		{ signal }
	);
	const raw = completion.choices[0]?.message.content;
	if (!raw) throw new Error('Folio model returned an empty response');
	return { raw, ...parseFolioResponse(raw) };
}

function configuredAi() {
	const baseURL = env.AI_BASE_URL?.trim();
	const apiKey = env.AI_API_KEY?.trim();
	const model = env.AI_MODEL?.trim();
	if (!baseURL) throw new Error('AI_BASE_URL is not set');
	if (!apiKey) throw new Error('AI_API_KEY is not set');
	if (!model) throw new Error('AI_MODEL is not set');
	return { client: new OpenAI({ apiKey, baseURL }), model };
}

export async function streamFolioTurn({
	folio,
	languageName,
	messages,
	contextStates = [],
	signal,
	onDelta
}: {
	folio: FolioExperienceDefinition;
	languageName: string;
	messages: ChatCompletionMessageParam[];
	contextStates?: string[];
	signal: AbortSignal;
	onDelta: (delta: string) => void;
}) {
	const ai = configuredAi();
	const completion = await ai.client.chat.completions.create(
		{
			model: ai.model,
			messages: buildFolioMessages(folio, languageName, messages, contextStates),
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
		if (visibleDelta) onDelta(visibleDelta);
	}
	const finalVisibleDelta = streamFilter.finish();
	if (finalVisibleDelta) onDelta(finalVisibleDelta);
	const raw = rawChunks.join('');
	return { raw, ...parseFolioResponse(raw) };
}
