import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
	generateContentStream: vi.fn()
}));

vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('$lib/server/ai', () => ({
	configuredAi: () => ({
		client: { models: { generateContentStream: mocks.generateContentStream } },
		model: 'gemini-test'
	})
}));

import { buildFolioContents, streamFolioTurn } from './engine';

const folio = {
	title: 'A quiet room',
	subtitle: null,
	introduction: null,
	instructions: 'Invite the visitor to look around.'
};

describe('Folio experience engine', () => {
	beforeEach(() => mocks.generateContentStream.mockReset());

	it('maps conversation roles to Gemini content roles', () => {
		expect(
			buildFolioContents([
				{ role: 'user', content: 'Hello' },
				{ role: 'assistant', content: 'Welcome' }
			])
		).toEqual([
			{ role: 'user', parts: [{ text: 'Hello' }] },
			{ role: 'model', parts: [{ text: 'Welcome' }] }
		]);
	});

	it('forwards visible model chunks as they arrive and hides metadata', async () => {
		mocks.generateContentStream.mockResolvedValue(
			(async function* () {
				yield { text: 'Hello' };
				yield { text: ' world\n\n<meta' };
				yield { text: 'data>{"options":["A","B","C"],"state":"waiting"}</metadata>' };
			})()
		);
		const deltas: string[] = [];

		const result = await streamFolioTurn({
			folio,
			languageName: 'English',
			messages: [{ role: 'user', content: 'Begin' }],
			signal: new AbortController().signal,
			onDelta: (delta) => deltas.push(delta)
		});

		expect(deltas.join('')).toBe('Hello world\n\n');
		expect(result).toEqual({
			raw: 'Hello world\n\n<metadata>{"options":["A","B","C"],"state":"waiting"}</metadata>',
			content: 'Hello world',
			options: ['A', 'B', 'C'],
			state: 'waiting'
		});
		expect(mocks.generateContentStream).toHaveBeenCalledWith(
			expect.objectContaining({
				model: 'gemini-test',
				contents: [{ role: 'user', parts: [{ text: 'Begin' }] }],
				config: expect.objectContaining({
					thinkingConfig: { thinkingLevel: 'LOW' }
				})
			})
		);
	});
});
