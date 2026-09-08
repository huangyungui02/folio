import { m } from '$lib/paraglide/messages.js';

type ExperienceMessage = {
	id: string;
	role: 'user' | 'assistant';
	content: string;
	failed?: boolean;
};

type SubmissionTestContextMessage = {
	role: 'user' | 'assistant';
	content: string;
};

type SubmissionTestStreamEvent =
	| { type: 'delta'; delta: string }
	| { type: 'result'; raw: string; options: string[] }
	| { type: 'done' }
	| { type: 'error'; message: string };

type SubmissionTestFolio = {
	id: string;
	title: string;
	imageLandscapeUrl: string | null;
	imagePortraitUrl: string | null;
	bgmUrl: string | null;
};

async function consumeStream(
	stream: ReadableStream<Uint8Array>,
	onEvent: (event: SubmissionTestStreamEvent) => void
) {
	const reader = stream.getReader();
	const decoder = new TextDecoder();
	let buffer = '';
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (value) buffer += decoder.decode(value, { stream: !done });
			const entries = buffer.split('\n\n');
			buffer = entries.pop() ?? '';
			for (const entry of entries) {
				const line = entry.split('\n').find((item) => item.startsWith('data: '));
				if (line) onEvent(JSON.parse(line.slice(6)) as SubmissionTestStreamEvent);
			}
			if (done) break;
		}
	} catch (error) {
		await reader.cancel(error).catch(() => undefined);
		throw error;
	} finally {
		reader.releaseLock();
	}
}

export class SubmissionTestState {
	messages = $state<ExperienceMessage[]>([]);
	options = $state<string[]>([]);
	draft = $state('');
	completedTurns = $state(0);
	creditsExhausted = $state(false);
	isStreaming = $state(false);
	requestError = $state<string | null>(null);
	failedStart = $state(false);
	backgroundVisible = $state(true);
	chatViewport = $state<HTMLElement | null>(null);
	chatEnd = $state<HTMLElement | null>(null);
	private contextMessages: SubmissionTestContextMessage[] = [];
	private activeRequest: AbortController | null = null;

	constructor(
		readonly folio: SubmissionTestFolio,
		readonly test: { initialMessage: string; maxTurns: number },
		private readonly localizedHref: (path: string) => string
	) {}

	get runId() {
		return this.completedTurns ? this.folio.id : null;
	}

	get isBusy() {
		return this.isStreaming;
	}

	get failedMessage() {
		return this.messages.find((message) => message.failed);
	}

	get hasFailedMessage() {
		return Boolean(this.failedMessage);
	}

	get lastMessageId() {
		return this.messages.at(-1)?.id ?? null;
	}

	get limitReached() {
		return this.completedTurns >= this.test.maxTurns;
	}

	get limitMessage() {
		return this.limitReached ? m.submission_test_limit_reached() : null;
	}

	initialize() {
		if (!this.completedTurns && !this.isStreaming) void this.streamReply();
	}

	destroy() {
		this.activeRequest?.abort();
	}

	private async responseError(response: Response) {
		const body = (await response.json().catch(() => null)) as {
			code?: string;
			message?: string;
		} | null;
		if (body?.code === 'CREDITS_EXHAUSTED') {
			this.creditsExhausted = true;
			return m.credits_exhausted_title();
		}
		return body?.message ?? m.submission_test_failed();
	}

	private async streamReply(content?: string, retryMessageId?: string) {
		if (this.limitReached) return;
		this.isStreaming = true;
		this.requestError = null;
		this.failedStart = false;
		this.options = [];
		const userMessageId = content ? (retryMessageId ?? crypto.randomUUID()) : null;
		if (content && userMessageId) {
			const existing = this.messages.find((message) => message.id === userMessageId);
			if (existing) existing.failed = false;
			else this.messages.push({ id: userMessageId, role: 'user', content });
		}
		const candidateMessages: SubmissionTestContextMessage[] = content
			? [...this.contextMessages, { role: 'user', content }]
			: [{ role: 'user', content: this.test.initialMessage }];
		const assistantId = crypto.randomUUID();
		this.messages.push({ id: assistantId, role: 'assistant', content: '' });
		const controller = new AbortController();
		this.activeRequest = controller;
		let result: Extract<SubmissionTestStreamEvent, { type: 'result' }> | null = null;
		let completed = false;

		try {
			const response = await fetch(this.localizedHref(`/api/submissions/${this.folio.id}/test`), {
				method: 'POST',
				signal: controller.signal,
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ messages: candidateMessages })
			});
			if (!response.ok || !response.body) throw new Error(await this.responseError(response));
			await consumeStream(response.body, (event) => {
				if (event.type === 'delta') {
					const assistant = this.messages.find((message) => message.id === assistantId);
					if (assistant) assistant.content += event.delta;
				}
				if (event.type === 'result') result = event;
				if (event.type === 'done') completed = true;
				if (event.type === 'error') throw new Error(event.message);
			});
			if (!completed || !result) throw new Error(m.submission_test_failed());
			const validResult = result as Extract<SubmissionTestStreamEvent, { type: 'result' }>;
			this.contextMessages = [
				...candidateMessages,
				{ role: 'assistant', content: validResult.raw }
			];
			this.options = validResult.options;
			this.completedTurns += 1;
		} catch (error) {
			controller.abort();
			this.messages = this.messages.filter((message) => message.id !== assistantId);
			const userMessage = this.messages.find((message) => message.id === userMessageId);
			if (userMessage) userMessage.failed = true;
			if (!content) this.failedStart = true;
			this.requestError = this.creditsExhausted
				? null
				: controller.signal.aborted
					? m.submission_test_stopped()
					: error instanceof Error
						? error.message
						: m.submission_test_failed();
		} finally {
			if (this.activeRequest === controller) this.activeRequest = null;
			this.isStreaming = false;
		}
	}

	send(content: string) {
		const message = content.trim();
		if (
			!message ||
			this.creditsExhausted ||
			this.isStreaming ||
			!this.runId ||
			this.hasFailedMessage ||
			this.limitReached
		)
			return;
		this.draft = '';
		void this.streamReply(message);
	}

	retry() {
		if (this.isStreaming || this.creditsExhausted || this.limitReached) return;
		if (this.failedMessage) {
			void this.streamReply(this.failedMessage.content, this.failedMessage.id);
			return;
		}
		if (this.failedStart) void this.streamReply();
	}

	restart() {
		if (this.isStreaming || this.creditsExhausted) return;
		this.messages = [];
		this.contextMessages = [];
		this.options = [];
		this.draft = '';
		this.completedTurns = 0;
		this.requestError = null;
		this.failedStart = false;
		this.chatViewport?.scrollTo({ top: 0 });
		void this.streamReply();
	}

	stop() {
		this.activeRequest?.abort();
	}
}
