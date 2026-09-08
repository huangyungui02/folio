<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';
	import ExperienceConversation from '$lib/components/experience-conversation.svelte';
	import ExperienceHeader from './experience-header.svelte';
	import ExperienceHistory from './experience-history.svelte';
	import { ExperienceState } from './experience-state.svelte';

	let { data }: PageProps = $props();
	const localizedHref = (path: string) => resolve(localizeHref(path) as Pathname);
	// The experience is intentionally a local session snapshot for the lifetime of this page.
	// svelte-ignore state_referenced_locally
	const state = new ExperienceState(data.folio, data.current, localizedHref);

	onMount(() => {
		state.initialize();
		return () => state.destroy();
	});

	$effect(() => {
		if (state.lastMessageId) {
			state.chatEnd?.scrollIntoView({ behavior: 'smooth', block: 'end' });
		}
	});
</script>

<svelte:head><title>{state.folio.title} · {m.experience_title()}</title></svelte:head>

<main class="fixed inset-0 h-svh overflow-hidden bg-background text-foreground">
	<div class="fixed inset-0" aria-hidden="true">
		{#if (state.folio.imagePortraitUrl || state.folio.imageLandscapeUrl) && state.backgroundVisible}
			<picture class="block size-full">
				{#if state.folio.imageLandscapeUrl}
					<source media="(min-width: 768px)" srcset={state.folio.imageLandscapeUrl} />
				{/if}
				<img
					src={state.folio.imagePortraitUrl ?? state.folio.imageLandscapeUrl}
					alt=""
					class="size-full object-cover object-center"
					fetchpriority="high"
				/>
			</picture>
		{/if}
	</div>

	<ExperienceHeader
		folio={state.folio}
		isBusy={state.isBusy}
		creditsExhausted={state.creditsExhausted}
		bind:backgroundVisible={state.backgroundVisible}
		onStartNew={() => state.startNew()}
		onOpenHistory={() => state.openHistory()}
	/>

	<ExperienceHistory
		bind:open={state.historyOpen}
		history={state.history}
		currentRunId={state.runId}
		isLoading={state.isHistoryLoading}
		error={state.historyError}
		onLoadRun={(id) => state.loadRun(id)}
		formatTime={(value) => state.formatHistoryTime(value)}
	/>

	<ExperienceConversation {state} accountHref={localizedHref('/account')} />
</main>
