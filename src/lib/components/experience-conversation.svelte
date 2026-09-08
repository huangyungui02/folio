<script lang="ts">
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { Textarea } from '$lib/components/ui/textarea';
	import { m } from '$lib/paraglide/messages.js';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Square from '@lucide/svelte/icons/square';
	import { marked } from 'marked';

	type ExperienceMessage = {
		id: string;
		role: 'user' | 'assistant';
		content: string;
		failed?: boolean;
	};

	type ExperienceConversationState = {
		folio: { imageLandscapeUrl: string | null; imagePortraitUrl: string | null };
		messages: ExperienceMessage[];
		options: string[];
		runId: string | null;
		draft: string;
		backgroundVisible: boolean;
		isStreaming: boolean;
		isBusy: boolean;
		creditsExhausted: boolean;
		hasFailedMessage: boolean;
		failedMessage: ExperienceMessage | undefined;
		failedStart: boolean;
		requestError: string | null;
		lastMessageId: string | null;
		limitReached: boolean;
		limitMessage: string | null;
		chatViewport: HTMLElement | null;
		chatEnd: HTMLElement | null;
		send(content: string): void;
		retry(): void;
		stop(): void;
	};

	let { state, accountHref }: { state: ExperienceConversationState; accountHref: string } =
		$props();

	function renderMarkdown(content: string) {
		return marked.parse(content, { async: false });
	}
</script>

<div
	bind:this={state.chatViewport}
	class="absolute inset-x-0 top-[env(safe-area-inset-top)] bottom-[env(safe-area-inset-bottom)] overflow-y-auto overscroll-y-none"
>
	<div
		class="relative mx-auto flex min-h-full max-w-2xl flex-col px-3 pt-[34svh] pb-16 sm:px-8 sm:pt-[38svh]"
	>
		<section
			class={[
				'flex flex-col gap-8',
				(state.folio.imagePortraitUrl || state.folio.imageLandscapeUrl) &&
					state.backgroundVisible &&
					'has-background'
			]}
			aria-live="polite"
			aria-busy={state.isStreaming}
		>
			{#each state.messages as message (message.id)}
				{#if message.role === 'user'}
					<div
						class="animate-in fade-in slide-in-from-bottom-4 flex flex-col items-end gap-1.5 duration-500"
					>
						<div
							class={[
								'quiet-capsule max-w-[85%] rounded-[24px] px-5 py-3 font-serif text-[15px] leading-relaxed font-light text-foreground/90 transition-all duration-300 sm:text-base',
								message.failed && 'border-destructive/35'
							]}
						>
							{message.content}
						</div>
					</div>
				{:else if message.content}
					<article
						class={[
							'assistant-markdown animate-in fade-in slide-in-from-bottom-4 rounded-[1.75rem] border border-transparent px-5 py-6 font-serif text-[17px] leading-[2] font-light tracking-wide text-foreground/95 duration-500 sm:px-6 sm:py-7 sm:text-lg sm:leading-[2.05]',
							(state.folio.imagePortraitUrl || state.folio.imageLandscapeUrl) &&
								state.backgroundVisible &&
								'readable-pad assistant-readable-pad'
						]}
					>
						<!-- The model output is intentionally rendered as Markdown, matching the formal experience. -->
						<!-- eslint-disable-next-line svelte/no-at-html-tags -->
						{@html renderMarkdown(message.content)}
					</article>
					{#if message.id === state.lastMessageId && !state.isStreaming && !state.creditsExhausted && !state.limitReached}
						<div
							class="animate-in fade-in slide-in-from-bottom-2 mt-6 flex flex-col gap-2.5 duration-700"
						>
							{#each state.options as option (option)}
								<button
									type="button"
									class="quiet-capsule group flex w-full items-center justify-between gap-3 rounded-[24px] px-5 py-3 text-left font-serif text-base leading-relaxed font-light text-foreground/90 transition-colors duration-200 focus-visible:ring-1 focus-visible:ring-ring/30 focus-visible:outline-none"
									onclick={() => state.send(option)}
								>
									<span class="flex-1 tracking-wide">{option}</span>
								</button>
							{/each}

							<form
								class="quiet-capsule rounded-[24px] p-1.5 transition-all duration-300 sm:p-2"
								onsubmit={(event) => {
									event.preventDefault();
									state.send(state.draft);
								}}
							>
								<div class="flex items-end gap-2.5">
									<Textarea
										bind:value={state.draft}
										rows={1}
										placeholder={m.experience_placeholder()}
										disabled={state.isBusy || !state.runId || state.hasFailedMessage}
										class="min-h-[38px] max-h-32 flex-1 resize-none border-0 bg-transparent! px-3 py-1.5 font-serif text-base leading-relaxed shadow-none placeholder:font-serif placeholder:font-light placeholder:text-foreground/70 focus-visible:ring-0 md:text-base"
									/>
									{#if state.isStreaming}
										<Button
											type="button"
											size="icon"
											variant="outline"
											class="size-9 shrink-0 rounded-full"
											onclick={() => state.stop()}
											aria-label={m.experience_stop()}
										>
											<Square class="size-3.5" />
										</Button>
									{:else}
										<Button
											type="submit"
											size="icon"
											disabled={!state.runId || !state.draft.trim() || state.hasFailedMessage}
											class="size-9 shrink-0 rounded-full"
											aria-label={m.experience_send()}
										>
											<ArrowUp class="size-4" />
										</Button>
									{/if}
								</div>
							</form>
						</div>
					{/if}
				{:else if state.isStreaming}
					<div
						class="waiting-indicator animate-in fade-in flex h-11 w-fit items-center gap-1.5 rounded-full px-4 duration-700"
						aria-hidden="true"
					>
						<div class="size-[5px] animate-pulse rounded-full bg-foreground/35"></div>
						<div
							class="size-[5px] animate-pulse rounded-full bg-foreground/35 [animation-delay:300ms]"
						></div>
						<div
							class="size-[5px] animate-pulse rounded-full bg-foreground/35 [animation-delay:600ms]"
						></div>
					</div>
				{/if}
			{/each}

			{#if state.requestError}
				<Alert.Root
					variant="destructive"
					class="animate-in fade-in slide-in-from-bottom-4 rounded-2xl border-foreground/10 bg-background/75 px-5 py-4 shadow-none backdrop-blur-xl duration-500"
				>
					<CircleAlert class="mt-0.5 size-4" />
					<div
						class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-5"
					>
						<Alert.Description class="text-sm leading-relaxed text-destructive/85">
							{state.requestError}
						</Alert.Description>
						{#if state.failedMessage || state.failedStart}
							<Button
								variant="destructive"
								size="sm"
								class="self-start rounded-full sm:self-auto"
								disabled={state.isBusy}
								onclick={() => state.retry()}
							>
								<RotateCcw />
								{m.experience_retry()}
							</Button>
						{/if}
					</div>
				</Alert.Root>
			{/if}
		</section>
		{#if state.creditsExhausted}
			<Alert.Root
				class="quiet-capsule animate-in fade-in slide-in-from-bottom-2 mt-8 flex items-center gap-3 rounded-[24px] px-4 py-3 shadow-none backdrop-blur-xl duration-500"
			>
				<CircleAlert class="size-4 shrink-0 text-muted-foreground" />
				<Alert.Title class="min-w-0 flex-1 text-sm leading-snug text-foreground/90">
					{m.credits_exhausted_title()}
				</Alert.Title>
				<Button variant="outline" size="xs" class="rounded-full" href={accountHref}>
					{m.credits_get_more()}
				</Button>
			</Alert.Root>
		{/if}
		{#if state.limitMessage}
			<Alert.Root class="quiet-capsule mt-8 rounded-[24px] px-5 py-4 shadow-none backdrop-blur-xl">
				<CircleAlert class="size-4 text-muted-foreground" />
				<Alert.Title class="text-sm leading-snug text-foreground/90">
					{state.limitMessage}
				</Alert.Title>
			</Alert.Root>
		{/if}
		<div bind:this={state.chatEnd}></div>
	</div>
</div>

<style>
	.readable-pad {
		border: 1px solid color-mix(in oklab, var(--foreground) 7%, transparent);
		background: var(--background);
	}

	.assistant-readable-pad {
		background: color-mix(in oklab, var(--background) 74%, transparent);
		backdrop-filter: blur(18px) saturate(110%);
	}

	.quiet-capsule {
		border: 1px solid color-mix(in oklab, var(--foreground) 6%, transparent);
		background: transparent;
	}

	.quiet-capsule:hover,
	.quiet-capsule:focus-within {
		border-color: color-mix(in oklab, var(--foreground) 13%, transparent);
		background: color-mix(in oklab, var(--foreground) 2.5%, transparent);
	}

	.has-background .quiet-capsule {
		border-color: color-mix(in oklab, var(--foreground) 9%, transparent);
		background: color-mix(in oklab, var(--background) 50%, transparent);
		backdrop-filter: blur(16px) saturate(110%);
	}

	.has-background .quiet-capsule:hover,
	.has-background .quiet-capsule:focus-within {
		border-color: color-mix(in oklab, var(--foreground) 16%, transparent);
		background: color-mix(in oklab, var(--background) 58%, transparent);
	}

	.waiting-indicator {
		background: color-mix(in oklab, var(--foreground) 2.5%, transparent);
	}

	.has-background .waiting-indicator {
		background: color-mix(in oklab, var(--background) 58%, transparent);
		backdrop-filter: blur(14px) saturate(110%);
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
