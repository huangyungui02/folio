<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import * as Drawer from '$lib/components/ui/drawer';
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
	const lastMessageId = $derived(messages.at(-1)?.id ?? null);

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

<main
	class="relative min-h-screen overflow-x-clip bg-background pb-[calc(10rem+env(safe-area-inset-bottom))] text-foreground"
>
	<div class="fixed inset-0" aria-hidden="true">
		{#if folio.coverUrl}
			<img
				src={folio.coverUrl}
				alt=""
				class="size-full object-cover object-center"
				fetchpriority="high"
			/>
		{:else}
			<div class="size-full bg-gradient-to-br from-accent via-background to-muted"></div>
		{/if}
		<div class="absolute inset-0 bg-background/20"></div>
	</div>

	<header class="experience-header fixed inset-x-0 top-0 z-20 pb-4 pt-[env(safe-area-inset-top)]">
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
									'relative h-auto w-full items-stretch justify-start overflow-hidden rounded-xl border px-4 py-3.5 text-left shadow-none transition-all duration-300',
									run.id === runId
										? 'border-primary/20 bg-primary/[0.045] hover:bg-primary/[0.065]'
										: 'border-border/55 bg-background/35 hover:border-border hover:bg-muted/45'
								]}
								onclick={() => loadRun(run.id)}
								aria-current={run.id === runId ? 'true' : undefined}
							>
								<span class="flex min-w-0 flex-1 flex-col self-stretch">
									{#if run.state}
										<span
											class="line-clamp-2 block whitespace-normal text-sm leading-relaxed text-foreground/80"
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

	<div
		class="relative mx-auto flex min-h-screen max-w-2xl flex-col px-4 pt-[34svh] sm:px-8 sm:pt-[38vh]"
	>
		{#if !accessActive}
			<Alert.Root class="liquid-glass mb-8 rounded-2xl">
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
		<section class="flex flex-col gap-7" aria-live="polite" aria-busy={isStreaming}>
			{#each messages as message (message.id)}
				{#if message.role === 'user'}
					<div
						class="animate-in fade-in slide-in-from-bottom-4 flex flex-col items-end gap-1.5 duration-500"
					>
						<div
							class={[
								'liquid-glass max-w-[85%] rounded-2xl rounded-tr-sm px-5 py-3.5 text-sm leading-relaxed text-foreground/90',
								message.failed && 'border-destructive/35'
							]}
						>
							{message.content}
						</div>
					</div>
				{:else if message.content}
					<article
						class="assistant-markdown liquid-glass animate-in fade-in slide-in-from-bottom-4 rounded-[1.75rem] px-5 py-5 font-serif text-[17px] leading-[1.85] text-foreground/90 duration-500 sm:px-7 sm:py-6 sm:text-lg sm:leading-[1.95]"
					>
						{@html renderAssistantContent(message.content)}
						{#if message.id === lastMessageId && options.length && !isStreaming && accessActive}
							<div
								class="animate-in fade-in slide-in-from-bottom-2 mt-5 flex flex-col gap-2.5 duration-500"
							>
								{#each options as option (option)}
									<Button
										variant="ghost"
										class="h-auto w-full justify-start whitespace-normal rounded-xl bg-background/55 px-4 py-3 text-left font-serif text-[15px] font-normal leading-relaxed hover:bg-background/75"
										onclick={() => send(option)}
									>
										<span class="flex-1">{option}</span>
									</Button>
								{/each}
							</div>
						{/if}
					</article>
				{:else if isStreaming}
					<div
						class="liquid-glass animate-in fade-in flex h-11 w-fit items-center gap-1.5 rounded-full px-5 duration-700"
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
					class="liquid-glass animate-in fade-in slide-in-from-bottom-4 rounded-2xl px-5 py-4 duration-500"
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
								class="self-start rounded-full sm:self-auto"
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
	</div>

	{#if accessActive}
		<div
			class="fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-30 mx-auto w-[calc(100%-2rem)] max-w-2xl sm:w-[calc(100%-4rem)]"
		>
			<form
				class="liquid-glass rounded-[30px] p-2.5"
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
						class="min-h-[40px] max-h-32 flex-1 resize-none border-0 bg-transparent! px-2.5 py-2 font-serif text-[15px] leading-relaxed shadow-none focus-visible:ring-0"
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
	.experience-header::before {
		position: absolute;
		inset: 0 0 -1.5rem;
		content: '';
		pointer-events: none;
		-webkit-backdrop-filter: blur(10px) saturate(115%);
		backdrop-filter: blur(10px) saturate(115%);
		-webkit-mask-image: linear-gradient(to bottom, black 0%, black 55%, transparent 100%);
		mask-image: linear-gradient(to bottom, black 0%, black 55%, transparent 100%);
	}

	.liquid-glass {
		border: 1px solid color-mix(in oklab, var(--foreground) 13%, transparent);
		background: color-mix(in oklab, var(--background) 52%, transparent);
		box-shadow:
			inset 0 1px 0 color-mix(in oklab, var(--foreground) 10%, transparent),
			0 18px 56px oklch(0 0 0 / 0.18);
		backdrop-filter: blur(24px) saturate(135%);
		-webkit-backdrop-filter: blur(24px) saturate(135%);
	}
	@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
		.liquid-glass {
			background: color-mix(in oklab, var(--background) 92%, transparent);
		}
	}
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
