<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import * as Drawer from '$lib/components/ui/drawer';
	import { Separator } from '$lib/components/ui/separator';
	import { Spinner } from '$lib/components/ui/spinner';
	import { Textarea } from '$lib/components/ui/textarea';
	import { IsMobile } from '$lib/hooks/is-mobile.svelte';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import History from '@lucide/svelte/icons/history';
	import Plus from '@lucide/svelte/icons/plus';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Square from '@lucide/svelte/icons/square';
	import { marked } from 'marked';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';

	type Message = {
		id: string;
		role: 'user' | 'assistant';
		content: string;
		failed?: boolean;
	};
	type RunSummary = {
		id: string;
		title: string;
		updatedAt: string;
		turnCount: number;
		state: string | null;
	};
	type SavedRun = {
		id: string;
		messages: Message[];
		options: string[];
	};
	const relativeTimeUnits = ['second', 'minute', 'hour', 'day', 'week', 'month', 'year'] as const;
	const relativeTimeDivisors = [60, 60, 24, 7, 4.345, 12] as const;
	type StreamEvent =
		| { type: 'ready'; runId: string }
		| { type: 'delta'; delta: string }
		| { type: 'options'; options: string[] }
		| { type: 'done'; runId: string }
		| { type: 'error'; message: string };
	let { data }: PageProps = $props();
	const folio = $derived(data.folio);
	const localizedHref = (path: string) => resolve(localizeHref(path) as Pathname);
	// These values seed local, user-editable experience state once when the page opens.
	// svelte-ignore state_referenced_locally
	const initialCurrent = data.current;
	let messages = $state<Message[]>(initialCurrent?.messages ?? []);
	let options = $state<string[]>(initialCurrent?.options ?? []);
	let runId = $state<string | null>(initialCurrent?.id ?? null);
	// svelte-ignore state_referenced_locally
	let accessActive = $state(data.access.active);
	let history = $state.raw<RunSummary[]>([]);
	let draft = $state('');
	// svelte-ignore state_referenced_locally
	let isStreaming = $state(!initialCurrent && accessActive);
	let isLoadingRun = $state(false);
	let isHistoryLoading = $state(false);
	let historyOpen = $state(false);
	let requestError = $state<string | null>(null);
	let failedStart = $state(false);
	let historyError = $state<string | null>(null);
	let chatEnd = $state<HTMLElement | null>(null);
	let activeRequest = $state<AbortController | null>(null);
	let relativeTimeFormatter = $state.raw<Intl.RelativeTimeFormat | null>(null);
	const isMobile = new IsMobile();
	const isBusy = $derived(isStreaming || isLoadingRun);
	const failedMessage = $derived(messages.find((message) => message.failed));
	const hasFailedMessage = $derived(Boolean(failedMessage));

	onMount(() => {
		relativeTimeFormatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
		if (!initialCurrent && accessActive) void streamReply('start');
		return () => activeRequest?.abort();
	});

	$effect(() => {
		if (messages.length) chatEnd?.scrollIntoView({ behavior: 'smooth', block: 'end' });
	});

	async function streamReply(
		action: 'start' | 'messages',
		content?: string,
		retryMessageId?: string
	) {
		isStreaming = true;
		requestError = null;
		failedStart = false;
		options = [];
		const userMessageId = content ? (retryMessageId ?? crypto.randomUUID()) : null;
		if (content && userMessageId) {
			const userMessage = messages.find((message) => message.id === userMessageId);
			if (userMessage) userMessage.failed = false;
			else messages.push({ id: userMessageId, role: 'user', content });
		}

		const assistantId = crypto.randomUUID();
		messages.push({ id: assistantId, role: 'assistant', content: '' });
		const controller = new AbortController();
		activeRequest = controller;
		let completed = false;

		try {
			const endpoint = localizedHref(
				action === 'start'
					? `/api/folio/${folio.id}/experience/start`
					: `/api/folio/${folio.id}/experience/messages`
			);
			const response = await fetch(endpoint, {
				method: 'POST',
				signal: controller.signal,
				headers: action === 'messages' ? { 'content-type': 'application/json' } : undefined,
				body: action === 'messages' ? JSON.stringify({ runId, content }) : undefined
			});
			if (!response.ok || !response.body) throw new Error(await responseError(response));

			await consumeStream(response.body, (event) => {
				if (event.type === 'ready') runId = event.runId;
				if (event.type === 'delta') {
					const assistant = messages.find((message) => message.id === assistantId);
					if (assistant) assistant.content += event.delta;
				}
				if (event.type === 'options') options = event.options;
				if (event.type === 'done') {
					runId = event.runId;
					completed = true;
				}
				if (event.type === 'error') throw new Error(event.message);
			});
			if (!completed) throw new Error(m.experience_error());
		} catch (error) {
			messages = messages.filter((message) => message.id !== assistantId);
			const userMessage = messages.find((message) => message.id === userMessageId);
			if (userMessage) userMessage.failed = true;
			if (!controller.signal.aborted) {
				if (action === 'start') {
					runId = null;
					failedStart = true;
				}
				requestError = accessActive
					? error instanceof Error
						? error.message
						: m.experience_error()
					: null;
			}
		} finally {
			if (activeRequest === controller) activeRequest = null;
			isStreaming = false;
		}
	}

	async function responseError(response: Response) {
		const body = (await response.json().catch(() => null)) as {
			code?: string;
			message?: string;
		} | null;
		if (body?.code === 'ACCESS_EXPIRED') {
			accessActive = false;
			return m.access_required_description();
		}
		return body?.message ?? m.experience_error();
	}

	async function refreshHistory() {
		isHistoryLoading = true;
		historyError = null;
		try {
			const response = await fetch(localizedHref(`/api/folio/${folio.id}/experience/runs`));
			if (!response.ok) throw new Error(await responseError(response));
			history = (await response.json()) as RunSummary[];
		} catch (error) {
			historyError = error instanceof Error ? error.message : m.experience_error();
		} finally {
			isHistoryLoading = false;
		}
	}

	function openHistory() {
		historyOpen = true;
		void refreshHistory();
	}

	async function loadRun(id: string) {
		if (isBusy) return;
		isLoadingRun = true;
		requestError = null;
		failedStart = false;
		try {
			const response = await fetch(localizedHref(`/api/folio/${folio.id}/experience/runs/${id}`));
			if (!response.ok) throw new Error(await responseError(response));
			const run = (await response.json()) as SavedRun;
			messages = run.messages;
			options = run.options;
			runId = run.id;
			draft = '';
			historyOpen = false;
		} catch (error) {
			requestError = error instanceof Error ? error.message : m.experience_error();
		} finally {
			isLoadingRun = false;
		}
	}

	async function consumeStream(
		stream: ReadableStream<Uint8Array>,
		onEvent: (event: StreamEvent) => void
	) {
		const reader = stream.getReader();
		const decoder = new TextDecoder();
		let buffer = '';
		while (true) {
			const { done, value } = await reader.read();
			if (value) buffer += decoder.decode(value, { stream: !done });
			const entries = buffer.split('\n\n');
			buffer = entries.pop() ?? '';
			for (const entry of entries) {
				const line = entry.split('\n').find((item) => item.startsWith('data: '));
				if (line) onEvent(JSON.parse(line.slice(6)) as StreamEvent);
			}
			if (done) break;
		}
	}

	function send(content: string) {
		const message = content.trim();
		if (!message || !accessActive || isStreaming || !runId || hasFailedMessage) return;
		draft = '';
		void streamReply('messages', message);
	}

	function retry() {
		if (isStreaming || !accessActive) return;
		if (failedMessage) {
			if (!runId) return;
			void streamReply('messages', failedMessage.content, failedMessage.id);
			return;
		}
		if (failedStart) void streamReply('start');
	}

	function startNew() {
		if (isBusy || !accessActive) return;
		messages = [];
		options = [];
		runId = null;
		draft = '';
		requestError = null;
		historyOpen = false;
		void streamReply('start');
	}

	function formatHistoryTime(value: string) {
		if (!relativeTimeFormatter) return '';
		let amount = (new Date(value).getTime() - Date.now()) / 1000;
		let unit = 0;
		while (unit < relativeTimeDivisors.length && Math.abs(amount) >= relativeTimeDivisors[unit]) {
			amount /= relativeTimeDivisors[unit];
			unit += 1;
		}
		return relativeTimeFormatter.format(Math.round(amount), relativeTimeUnits[unit]);
	}

	function formatTurnCount(value: number) {
		return `${value} ${m.experience_turn_unit()}`;
	}

	function renderAssistantContent(content: string) {
		return marked.parse(content);
	}

	function stop() {
		activeRequest?.abort();
	}
</script>

<svelte:head><title>{folio.title} · {m.experience_title()}</title></svelte:head>

<main class="min-h-screen bg-background pb-40 text-foreground">
	<header
		class="fixed inset-x-0 top-0 z-20 h-24 before:absolute before:inset-0 before:bg-gradient-to-b before:from-background/95 before:via-background/75 before:to-transparent before:backdrop-blur-md before:[mask-image:linear-gradient(to_bottom,black_0%,black_70%,transparent_100%)]"
	>
		<div
			class="relative mx-auto flex h-20 w-full max-w-[800px] items-center justify-between gap-4 px-6 sm:px-8"
		>
			<div class="flex min-w-0 items-center gap-4">
				<Button
					variant="glass"
					size="icon"
					href={localizedHref(`/folio/${folio.id}`)}
					class="rounded-full"
					aria-label={m.experience_back()}
				>
					<ArrowLeft />
				</Button>
				<span class="truncate font-serif text-lg font-semibold tracking-wide">{folio.title}</span>
			</div>
			<div class="flex shrink-0 items-center gap-1">
				<Button
					variant="glass"
					size="icon"
					class="rounded-full"
					disabled={isBusy || !accessActive}
					onclick={startNew}
					aria-label={m.experience_new()}
					title={m.experience_new()}
				>
					<Plus />
				</Button>
				<Button
					variant="glass"
					size="icon"
					class="rounded-full"
					disabled={isBusy}
					onclick={openHistory}
					aria-label={m.experience_history()}
					title={m.experience_history()}
				>
					<History />
				</Button>
			</div>
		</div>
	</header>

	<Drawer.Root bind:open={historyOpen} direction={isMobile.current ? 'bottom' : 'right'}>
		<Drawer.Content class="w-full">
			<Drawer.Header>
				<Drawer.Title class="font-serif text-lg">{m.experience_history_title()}</Drawer.Title>
			</Drawer.Header>
			<div class="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-5">
				{#if isHistoryLoading && !history.length}
					<div class="flex flex-1 items-center justify-center py-12">
						<Spinner />
					</div>
				{:else if historyError && !history.length}
					<p class="px-4 py-8 text-center text-sm text-muted-foreground">{historyError}</p>
				{:else if !history.length}
					<p class="px-4 py-8 text-center text-sm text-muted-foreground">
						{m.experience_history_empty()}
					</p>
				{:else}
					<div class="grid grid-cols-1 gap-2.5">
						{#each history as run (run.id)}
							<Button
								variant="ghost"
								class={[
									'group relative h-auto w-full items-stretch justify-start gap-3 overflow-hidden rounded-xl border px-3 py-3 text-left shadow-none transition-all duration-300',
									run.id === runId
										? 'border-primary/20 bg-primary/[0.045] hover:bg-primary/[0.065]'
										: 'border-border/55 bg-background/35 hover:border-border hover:bg-muted/45'
								]}
								onclick={() => loadRun(run.id)}
								aria-current={run.id === runId ? 'true' : undefined}
							>
								<span
									class="relative aspect-[4/3] w-28 shrink-0 self-start overflow-hidden rounded-lg bg-muted"
								>
									{#if folio.coverUrl}
										<img
											src={folio.coverUrl}
											alt=""
											loading="lazy"
											class="size-full object-cover opacity-90 transition duration-500 group-hover:scale-[1.03] group-hover:opacity-100"
										/>
									{:else}
										<span
											class="flex size-full items-center justify-center bg-gradient-to-br from-muted to-secondary font-serif text-xl text-muted-foreground/45"
											aria-hidden="true"
										>
											{run.title.slice(0, 1)}
										</span>
									{/if}
								</span>
								<span class="flex min-w-0 flex-1 flex-col self-stretch py-0.5">
									<span class="flex items-start gap-2">
										<span
											class="line-clamp-1 min-w-0 flex-1 whitespace-normal font-serif text-[15px] font-medium tracking-[0.01em] text-foreground"
										>
											{run.title}
										</span>
										<span
											class="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary opacity-0 transition-opacity data-[current=true]:opacity-100"
											data-current={run.id === runId}
											aria-hidden="true"
										></span>
									</span>
									{#if run.state}
										<span
											class="mt-1 line-clamp-2 block whitespace-normal text-xs leading-relaxed text-muted-foreground"
										>
											{run.state}
										</span>
									{/if}
									<span
										class="mt-auto flex items-center justify-between gap-3 pt-2 text-[11px] tracking-wide text-muted-foreground/80"
									>
										<span>{formatHistoryTime(run.updatedAt)}</span>
										<span>{formatTurnCount(run.turnCount)}</span>
									</span>
								</span>
							</Button>
						{/each}
					</div>
				{/if}
			</div>
		</Drawer.Content>
	</Drawer.Root>

	<div class="mx-auto flex min-h-screen max-w-2xl flex-col px-5 pt-24 sm:px-8">
		{#if !accessActive}
			<Alert.Root class="mb-8">
				<CircleAlert />
				<Alert.Title>{m.access_required_title()}</Alert.Title>
				<Alert.Description>{m.access_required_description()}</Alert.Description>
				<Alert.Action>
					<Button variant="outline" size="sm" href={localizedHref('/account')}>
						{m.access_go_to_account()}
					</Button>
				</Alert.Action>
			</Alert.Root>
		{/if}
		<section class="flex flex-col gap-9" aria-live="polite" aria-busy={isStreaming}>
			{#each messages as message (message.id)}
				{#if message.role === 'user'}
					<div
						class="animate-in fade-in slide-in-from-bottom-4 flex flex-col items-end gap-1.5 duration-500"
					>
						<div
							class={[
								'max-w-[85%] rounded-2xl rounded-tr-sm border border-border/40 bg-secondary/40 px-5 py-3.5 text-sm leading-relaxed text-foreground/90',
								message.failed && 'border-destructive/35'
							]}
						>
							{message.content}
						</div>
					</div>
				{:else if message.content}
					<article
						class="assistant-markdown animate-in fade-in slide-in-from-bottom-4 font-serif text-[17px] leading-[1.85] text-foreground/90 duration-500 sm:text-lg sm:leading-[1.95]"
					>
						{@html renderAssistantContent(message.content)}
					</article>
				{:else if isStreaming}
					<div
						class="animate-in fade-in flex h-10 items-center gap-1.5 duration-700"
						aria-hidden="true"
					>
						<div class="dot-breath size-[5px] rounded-full bg-foreground/35"></div>
						<div class="dot-breath delay-300 size-[5px] rounded-full bg-foreground/35"></div>
						<div class="dot-breath delay-600 size-[5px] rounded-full bg-foreground/35"></div>
					</div>
				{/if}
			{/each}

			{#if requestError}
				<Alert.Root
					variant="destructive"
					class="animate-in fade-in slide-in-from-bottom-4 rounded-2xl border-destructive/20 bg-destructive/[0.035] px-5 py-4 shadow-none duration-500"
				>
					<CircleAlert class="mt-0.5 size-4" />
					<div
						class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-5"
					>
						<Alert.Description class="text-sm leading-relaxed text-destructive/85">
							{requestError}
						</Alert.Description>
						{#if failedMessage || failedStart}
							<Button
								variant="destructive"
								size="sm"
								class="self-start rounded-full bg-destructive px-4 text-white shadow-sm hover:bg-destructive/90 sm:self-auto"
								disabled={isBusy}
								onclick={retry}
							>
								<RotateCcw />
								{m.experience_retry()}
							</Button>
						{/if}
					</div>
				</Alert.Root>
			{/if}
		</section>
		<div bind:this={chatEnd}></div>

		{#if options.length && !isStreaming && accessActive}
			<div class="animate-in fade-in slide-in-from-bottom-4 mt-4 grid gap-3.5 duration-500">
				<div class="flex items-center gap-2">
					<Separator class="flex-1" />
					<span class="font-serif text-[11px] italic tracking-wider text-muted-foreground/50"
						>{m.experience_choose()}</span
					>
					<Separator class="flex-1" />
				</div>
				<div class="grid gap-3">
					{#each options as option, index (option)}
						<Button
							variant="outline"
							class="group h-auto items-start justify-start gap-4 whitespace-normal rounded-2xl border-border/45 bg-card/45 px-5 py-4 text-left font-serif text-[15px] leading-relaxed hover:-translate-y-0.5 hover:bg-accent/40"
							onclick={() => send(option)}
						>
							<span
								class="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
								>{index + 1}</span
							><span class="flex-1">{option}</span>
						</Button>
					{/each}
				</div>
			</div>
		{/if}
	</div>

	{#if accessActive}
		<div
			class="fixed inset-x-0 bottom-6 z-30 mx-auto w-[calc(100%-2rem)] max-w-2xl sm:w-[calc(100%-4rem)]"
		>
			<form
				class="rounded-[30px] border border-border/40 bg-background/85 p-2.5 shadow-lg backdrop-blur-md"
				onsubmit={(event) => {
					event.preventDefault();
					send(draft);
				}}
			>
				<div class="flex items-end gap-3">
					<Textarea
						bind:value={draft}
						rows={1}
						placeholder={m.experience_placeholder()}
						disabled={isBusy || !runId || hasFailedMessage}
						class="min-h-[40px] max-h-32 flex-1 resize-none border-0 bg-transparent px-2.5 py-2 font-serif text-[15px] leading-relaxed shadow-none focus-visible:ring-0"
					/>
					{#if isStreaming}<Button
							type="button"
							size="icon"
							variant="outline"
							class="size-10 shrink-0 rounded-full"
							onclick={stop}
							aria-label={m.experience_stop()}><Square /></Button
						>{:else}<Button
							type="submit"
							size="icon"
							disabled={!runId || !draft.trim() || hasFailedMessage}
							class="size-10 shrink-0 rounded-full"
							aria-label={m.experience_send()}><ArrowUp /></Button
						>{/if}
				</div>
			</form>
		</div>
	{/if}
</main>

<style>
	@keyframes dot-breath {
		0%,
		100% {
			opacity: 0.15;
			transform: scale(0.92);
		}
		50% {
			opacity: 0.45;
			transform: scale(1.02);
		}
	}
	.dot-breath {
		animation: dot-breath 2.2s infinite ease-in-out;
	}
	.delay-300 {
		animation-delay: 300ms;
	}
	.delay-600 {
		animation-delay: 600ms;
	}
	.assistant-markdown :global(p + p),
	.assistant-markdown :global(p + ul),
	.assistant-markdown :global(p + ol),
	.assistant-markdown :global(ul + p),
	.assistant-markdown :global(ol + p) {
		margin-top: 0.9rem;
	}
	.assistant-markdown :global(ul) {
		list-style: disc;
		padding-left: 1.4rem;
	}
	.assistant-markdown :global(ol) {
		list-style: decimal;
		padding-left: 1.4rem;
	}
	.assistant-markdown :global(li + li) {
		margin-top: 0.25rem;
	}
	.assistant-markdown :global(em) {
		color: color-mix(in oklab, currentColor 82%, transparent);
	}
</style>
