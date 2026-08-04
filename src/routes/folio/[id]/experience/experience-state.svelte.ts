import { m } from '$lib/paraglide/messages.js';
import { SvelteDate } from 'svelte/reactivity';
import { consumeStream, fetchRun, fetchRuns, requestError } from './experience-api';
import type { ExperienceFolio, ExperienceMessage, RunSummary, SavedRun } from './experience-types';

const relativeTimeUnits = ['second', 'minute', 'hour', 'day', 'week', 'month', 'year'] as const;
const relativeTimeDivisors = [60, 60, 24, 7, 4.345, 12] as const;

export class ExperienceState {
	messages = $state<ExperienceMessage[]>([]);
	options = $state<string[]>([]);
	runId = $state<string | null>(null);
	accessActive = $state(false);
	history = $state.raw<RunSummary[]>([]);
	draft = $state('');
	isStreaming = $state(false);
	isLoadingRun = $state(false);
	isHistoryLoading = $state(false);
	historyOpen = $state(false);
	requestError = $state<string | null>(null);
	failedStart = $state(false);
	historyError = $state<string | null>(null);
	backgroundVisible = $state(true);
	chatViewport = $state<HTMLElement | null>(null);
	chatEnd = $state<HTMLElement | null>(null);
	relativeTimeFormatter = $state.raw<Intl.RelativeTimeFormat | null>(null);

	private activeRequest: AbortController | null = null;

	constructor(
		readonly folio: ExperienceFolio,
		current: SavedRun | null,
		accessActive: boolean,
		private readonly localizedHref: (path: string) => string
	) {
		this.messages =
			current?.messages ??
			(folio.opening
				? [{ id: 'folio-opening', role: 'assistant', content: folio.opening.content }]
				: []);
		this.options = current?.options ?? folio.opening?.options ?? [];
		this.runId = current?.id ?? null;
		this.accessActive = accessActive;
		this.isStreaming = !current && !folio.opening && accessActive;
	}

	get isBusy() {
		return this.isStreaming || this.isLoadingRun;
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

	initialize() {
		this.relativeTimeFormatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
		if (!this.runId && !this.folio.opening && this.accessActive) void this.streamReply('start');
	}

	destroy() {
		this.activeRequest?.abort();
	}

	private async getError(response: Response) {
		const error = await requestError(response, m.experience_error());
		if (error.accessExpired) {
			this.accessActive = false;
			return m.access_required_description();
		}
		return error.message;
	}

	private async streamReply(
		action: 'start' | 'messages',
		content?: string,
		retryMessageId?: string
	) {
		this.isStreaming = true;
		this.requestError = null;
		this.failedStart = false;
		this.options = [];
		const userMessageId = content ? (retryMessageId ?? crypto.randomUUID()) : null;
		if (content && userMessageId) {
			const userMessage = this.messages.find((message) => message.id === userMessageId);
			if (userMessage) userMessage.failed = false;
			else this.messages.push({ id: userMessageId, role: 'user', content });
		}

		const assistantId = crypto.randomUUID();
		this.messages.push({ id: assistantId, role: 'assistant', content: '' });
		const controller = new AbortController();
		this.activeRequest = controller;
		let completed = false;

		try {
			const endpoint = this.localizedHref(
				action === 'start'
					? `/api/folio/${this.folio.id}/experience/start`
					: `/api/folio/${this.folio.id}/experience/messages`
			);
			const response = await fetch(endpoint, {
				method: 'POST',
				signal: controller.signal,
				headers: content ? { 'content-type': 'application/json' } : undefined,
				body: content
					? JSON.stringify(action === 'messages' ? { runId: this.runId, content } : { content })
					: undefined
			});
			if (!response.ok || !response.body) throw new Error(await this.getError(response));

			await consumeStream(response.body, (event) => {
				if (event.type === 'ready') this.runId = event.runId;
				if (event.type === 'delta') {
					const assistant = this.messages.find((message) => message.id === assistantId);
					if (assistant) assistant.content += event.delta;
				}
				if (event.type === 'options') this.options = event.options;
				if (event.type === 'done') {
					this.runId = event.runId;
					completed = true;
				}
				if (event.type === 'error') throw new Error(event.message);
			});
			if (!completed) throw new Error(m.experience_error());
		} catch (error) {
			this.messages = this.messages.filter((message) => message.id !== assistantId);
			const userMessage = this.messages.find((message) => message.id === userMessageId);
			if (userMessage) userMessage.failed = true;
			if (action === 'start') {
				this.runId = null;
				this.failedStart = true;
			}
			if (!controller.signal.aborted) {
				this.requestError = this.accessActive
					? error instanceof Error
						? error.message
						: m.experience_error()
					: null;
			}
		} finally {
			if (this.activeRequest === controller) this.activeRequest = null;
			this.isStreaming = false;
		}
	}

	async refreshHistory() {
		this.isHistoryLoading = true;
		this.historyError = null;
		try {
			const { response, runs } = await fetchRuns(this.localizedHref, this.folio.id);
			if (!response.ok) throw new Error(await this.getError(response));
			this.history = runs as RunSummary[];
		} catch (error) {
			this.historyError = error instanceof Error ? error.message : m.experience_error();
		} finally {
			this.isHistoryLoading = false;
		}
	}

	openHistory() {
		this.historyOpen = true;
		void this.refreshHistory();
	}

	async loadRun(id: string) {
		if (this.isBusy) return;
		this.isLoadingRun = true;
		this.requestError = null;
		this.failedStart = false;
		try {
			const { response, run } = await fetchRun(this.localizedHref, this.folio.id, id);
			if (!response.ok || !run) throw new Error(await this.getError(response));
			this.messages = run.messages;
			this.options = run.options;
			this.runId = run.id;
			this.draft = '';
			this.historyOpen = false;
		} catch (error) {
			this.requestError = error instanceof Error ? error.message : m.experience_error();
		} finally {
			this.isLoadingRun = false;
		}
	}

	send(content: string) {
		const message = content.trim();
		if (
			!message ||
			!this.accessActive ||
			this.isStreaming ||
			(!this.runId && !this.folio.opening) ||
			this.hasFailedMessage
		)
			return;
		this.draft = '';
		void this.streamReply(this.runId ? 'messages' : 'start', message);
	}

	retry() {
		if (this.isStreaming || !this.accessActive) return;
		if (this.failedMessage) {
			void this.streamReply(
				this.runId ? 'messages' : 'start',
				this.failedMessage.content,
				this.failedMessage.id
			);
			return;
		}
		if (this.failedStart) void this.streamReply('start');
	}

	startNew() {
		if (this.isBusy || !this.accessActive) return;
		this.messages = this.folio.opening
			? [{ id: 'folio-opening', role: 'assistant', content: this.folio.opening.content }]
			: [];
		this.options = this.folio.opening?.options ?? [];
		this.runId = null;
		this.draft = '';
		this.requestError = null;
		this.historyOpen = false;
		this.chatViewport?.scrollTo({ top: 0 });
		if (!this.folio.opening) void this.streamReply('start');
	}

	stop() {
		this.activeRequest?.abort();
	}

	formatHistoryTime(value: string) {
		if (!this.relativeTimeFormatter) return '';
		let amount = (new SvelteDate(value).getTime() - SvelteDate.now()) / 1000;
		let unit = 0;
		while (unit < relativeTimeDivisors.length && Math.abs(amount) >= relativeTimeDivisors[unit]) {
			amount /= relativeTimeDivisors[unit];
			unit += 1;
		}
		return this.relativeTimeFormatter.format(Math.round(amount), relativeTimeUnits[unit]);
	}
}
