import { GoogleGenAI } from '@google/genai';

export type AiEnvironment = Pick<Env, 'AI_BASE_URL' | 'AI_API_KEY' | 'AI_MODEL'>;

export function configuredAi(source: AiEnvironment) {
	const baseUrl = source.AI_BASE_URL?.trim();
	const apiKey = source.AI_API_KEY?.trim();
	const model = source.AI_MODEL?.trim();
	if (!baseUrl) throw new Error('AI_BASE_URL is not set');
	if (!apiKey) throw new Error('AI_API_KEY is not set');
	if (!model) throw new Error('AI_MODEL is not set');

	return {
		client: new GoogleGenAI({ apiKey, httpOptions: { baseUrl } }),
		model
	};
}
