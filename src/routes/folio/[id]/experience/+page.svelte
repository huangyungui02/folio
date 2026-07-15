<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { Separator } from '$lib/components/ui/separator';
	import { Textarea } from '$lib/components/ui/textarea';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import Square from '@lucide/svelte/icons/square';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';

	type Message = { id: string; role: 'user' | 'assistant'; content: string };
	type StreamEvent =
		| { type: 'ready'; runId: string }
		| { type: 'delta'; delta: string }
		| { type: 'options'; options: string[] }
		| { type: 'done'; runId: string; ended: boolean }
		| { type: 'error'; message: string };

	let { data }: PageProps = $props();
	const folio = $derived(data.folio);
	const localizedHref = (path: string) => resolve(localizeHref(path) as Pathname);
	let messages = $state<Message[]>([]);
	let options = $state<string[]>([]);
	let runId = $state<string | null>(null);
	let draft = $state('');
	let isStreaming = $state(true);
	let isEnded = $state(false);
	let requestError = $state<string | null>(null);
	let chatEnd = $state<HTMLElement | null>(null);
	let activeRequest = $state<AbortController | null>(null);

	onMount(() => {
		void streamReply('start');
		return () => activeRequest?.abort();
	});

	$effect(() => {
		if (messages.length) chatEnd?.scrollIntoView({ behavior: 'smooth', block: 'end' });
	});

	async function streamReply(action: 'start' | 'messages', content?: string) {
		isStreaming = true;
		requestError = null;
		options = [];
		const userMessageId = content ? crypto.randomUUID() : null;
		if (content && userMessageId) messages.push({ id: userMessageId, role: 'user', content });

		const assistantId = crypto.randomUUID();
		messages.push({ id: assistantId, role: 'assistant', content: '' });
		const controller = new AbortController();
		activeRequest = controller;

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
					isEnded = event.ended;
				}
				if (event.type === 'error') throw new Error(event.message);
			});
		} catch (error) {
			messages = messages.filter(
				(message) => message.id !== assistantId && message.id !== userMessageId
			);
			if (!controller.signal.aborted) {
				requestError = error instanceof Error ? error.message : m.experience_error();
			}
		} finally {
			if (activeRequest === controller) activeRequest = null;
			isStreaming = false;
		}
	}

	async function responseError(response: Response) {
		const body = (await response.json().catch(() => null)) as { message?: string } | null;
		return body?.message ?? m.experience_error();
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
		if (!message || isStreaming || isEnded || !runId) return;
		draft = '';
		void streamReply('messages', message);
	}

	function stop() {
		activeRequest?.abort();
	}
</script>

<svelte:head><title>{folio.title} · {m.experience_title()}</title></svelte:head>

<main class="min-h-screen bg-background pb-40 text-foreground">
	<header class="sticky top-0 z-20 border-b border-border/30 bg-background/85 backdrop-blur-md">
		<div class="mx-auto flex h-16 max-w-3xl items-center px-5 sm:px-8">
			<div class="flex min-w-0 items-center gap-4">
				<Button
					variant="ghost"
					size="icon"
					href={localizedHref(`/folio/${folio.id}`)}
					class="rounded-full"
					aria-label={m.experience_back()}
				>
					<ArrowLeft />
				</Button>
				<span class="truncate font-serif text-lg font-semibold tracking-wide">{folio.title}</span>
			</div>
		</div>
	</header>

	<div class="mx-auto flex min-h-[calc(100vh-4rem)] max-w-2xl flex-col px-5 pt-10 sm:px-8">
		<section class="flex flex-col gap-9" aria-live="polite" aria-busy={isStreaming}>
			{#each messages as message (message.id)}
				{#if message.role === 'user'}
					<div class="animate-in fade-in slide-in-from-bottom-4 flex justify-end duration-500">
						<div
							class="max-w-[85%] rounded-2xl rounded-tr-sm border border-border/40 bg-secondary/40 px-5 py-3.5 text-sm leading-relaxed text-foreground/90"
						>
							{message.content}
						</div>
					</div>
				{:else if message.content}
					<article
						class="animate-in fade-in slide-in-from-bottom-4 whitespace-pre-wrap font-serif text-[17px] leading-[1.85] text-foreground/90 duration-500 sm:text-lg sm:leading-[1.95]"
					>
						{message.content}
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

			{#if requestError}<Alert.Root
					variant="destructive"
					class="animate-in fade-in slide-in-from-bottom-4 duration-500"
				>
					<Alert.Title>{m.experience_error()}</Alert.Title>
					<Alert.Description>{requestError}</Alert.Description>
				</Alert.Root>{/if}
		</section>
		<div bind:this={chatEnd}></div>

		{#if options.length && !isStreaming}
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

		{#if isEnded}<div
				class="animate-in fade-in slide-in-from-bottom-4 mt-16 flex flex-col items-center gap-4 text-center duration-500"
			>
				<Separator class="w-24" />
				<p class="font-serif text-base italic text-muted-foreground/80">{m.experience_ended()}</p>
				<p class="max-w-xs text-xs leading-normal text-muted-foreground/50">
					{m.experience_ended_copy()}
				</p>
				<Button
					variant="outline"
					class="mt-2 rounded-full px-6 font-serif"
					href={localizedHref(`/folio/${folio.id}`)}>{m.experience_return()}</Button
				>
			</div>{/if}
	</div>

	{#if !isEnded}<div
			class="fixed inset-x-0 bottom-6 z-30 mx-auto w-[calc(100%-2rem)] max-w-2xl sm:w-[calc(100%-4rem)]"
		>
			<form
				class="rounded-2xl border border-border/40 bg-background/85 p-2.5 shadow-lg backdrop-blur-md"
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
						disabled={isStreaming || !runId}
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
							disabled={!runId || !draft.trim()}
							class="size-10 shrink-0 rounded-full"
							aria-label={m.experience_send()}><ArrowUp /></Button
						>{/if}
				</div>
			</form>
		</div>{/if}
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
</style>
