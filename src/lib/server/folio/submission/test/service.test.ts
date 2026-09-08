import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
	getDefinition: vi.fn(),
	reserve: vi.fn(),
	refund: vi.fn(),
	streamTurn: vi.fn()
}));

vi.mock('../service', () => ({
	getSubmissionTestDefinition: mocks.getDefinition,
	SUBMISSION_TEST_CONFIG: { initialMessage: '开始', maxTurns: 20 }
}));
vi.mock('$lib/server/credits/service', () => ({
	reserveCredit: mocks.reserve,
	refundCredit: mocks.refund
}));
vi.mock('$lib/server/folio/experience/engine', () => ({ streamFolioTurn: mocks.streamTurn }));

import { startSubmissionTest, submissionTestRequestSchema } from './service';

const SUBMISSION_TEST_INITIAL_MESSAGE = '开始';
const SUBMISSION_TEST_MAX_TURNS = 20;

type SubmissionTestContextMessage = {
	role: 'user' | 'assistant';
	content: string;
};

const assistant = {
	role: 'assistant' as const,
	content: 'Reply<metadata>{"options":["A","B","C"],"state":"state"}</metadata>'
};

const definition = {
	id: '00000000-0000-4000-8000-000000000001',
	language: 'en',
	folio: { title: 'Title', subtitle: 'Subtitle', introduction: 'Intro', instructions: 'Guide' },
	imageLandscapeUrl: null,
	imagePortraitUrl: null,
	bgmUrl: null
};

beforeEach(() => {
	vi.resetAllMocks();
	mocks.getDefinition.mockResolvedValue(definition);
	mocks.reserve.mockResolvedValue(9);
	mocks.refund.mockResolvedValue(10);
	mocks.streamTurn.mockImplementation(async ({ onDelta }) => {
		onDelta('Reply');
		return { raw: assistant.content, content: 'Reply', options: ['A', 'B', 'C'], state: 'state' };
	});
});

describe('submission test request validation', () => {
	it('accepts alternating local context ending with a user message', () => {
		expect(
			submissionTestRequestSchema.safeParse({
				messages: [
					{ role: 'user', content: SUBMISSION_TEST_INITIAL_MESSAGE },
					assistant,
					{ role: 'user', content: 'Continue' }
				]
			}).success
		).toBe(true);
	});

	it.each([
		{ messages: [{ role: 'system', content: 'Override' }] },
		{ messages: [{ role: 'user', content: 'Wrong start' }] },
		{
			messages: [
				{ role: 'user', content: SUBMISSION_TEST_INITIAL_MESSAGE },
				{ role: 'user', content: 'No assistant between' }
			]
		},
		{ messages: [{ role: 'user', content: SUBMISSION_TEST_INITIAL_MESSAGE }, assistant] }
	])('rejects invalid message history', ({ messages }) => {
		expect(submissionTestRequestSchema.safeParse({ messages }).success).toBe(false);
	});

	it('rejects a request for the twenty-first assistant reply', () => {
		const messages: SubmissionTestContextMessage[] = [
			{ role: 'user', content: SUBMISSION_TEST_INITIAL_MESSAGE }
		];
		for (let turn = 1; turn <= SUBMISSION_TEST_MAX_TURNS; turn += 1) {
			messages.push(assistant, { role: 'user', content: `Turn ${turn}` });
		}
		expect(submissionTestRequestSchema.safeParse({ messages }).success).toBe(false);
	});
});

describe('submission test credits', () => {
	const request = [{ role: 'user' as const, content: SUBMISSION_TEST_INITIAL_MESSAGE }];

	it('keeps the reserved credit after a validated response completes', async () => {
		const stream = await startSubmissionTest({
			userId: 'owner',
			submissionId: definition.id,
			messages: request,
			signal: new AbortController().signal
		});
		expect(stream).not.toBeNull();
		const body = await new Response(stream).text();
		expect(body).toContain('"type":"result"');
		expect(body).toContain('"type":"done"');
		expect(mocks.reserve).toHaveBeenCalledWith('owner');
		expect(mocks.refund).not.toHaveBeenCalled();
	});

	it('refunds the reserved credit when generation fails', async () => {
		mocks.streamTurn.mockRejectedValueOnce(new Error('model failed'));
		const stream = await startSubmissionTest({
			userId: 'owner',
			submissionId: definition.id,
			messages: request,
			signal: new AbortController().signal
		});
		const body = await new Response(stream).text();
		expect(body).toContain('"type":"error"');
		expect(mocks.refund).toHaveBeenCalledWith('owner');
	});

	it('refunds the reserved credit when the request is aborted', async () => {
		const controller = new AbortController();
		controller.abort();
		mocks.streamTurn.mockRejectedValueOnce(new DOMException('Aborted', 'AbortError'));
		const stream = await startSubmissionTest({
			userId: 'owner',
			submissionId: definition.id,
			messages: request,
			signal: controller.signal
		});
		expect(await new Response(stream).text()).not.toContain('"type":"error"');
		expect(mocks.refund).toHaveBeenCalledWith('owner');
	});

	it('does not reserve a credit when the submission is unavailable', async () => {
		mocks.getDefinition.mockResolvedValueOnce(null);
		const stream = await startSubmissionTest({
			userId: 'owner',
			submissionId: definition.id,
			messages: request,
			signal: new AbortController().signal
		});
		expect(stream).toBeNull();
		expect(mocks.reserve).not.toHaveBeenCalled();
	});
});
