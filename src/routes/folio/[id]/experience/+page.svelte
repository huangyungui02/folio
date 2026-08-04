<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';
	import ExperienceConversation from './ExperienceConversation.svelte';
	import ExperienceHeader from './ExperienceHeader.svelte';
	import ExperienceHistory from './ExperienceHistory.svelte';
	import { ExperienceState } from './experience-state.svelte';

	let { data }: PageProps = $props();
	const localizedHref = (path: string) => resolve(localizeHref(path) as Pathname);
	// The experience is intentionally a local session snapshot for the lifetime of this page.
	// svelte-ignore state_referenced_locally
	const state = new ExperienceState(data.folio, data.current, data.access.active, localizedHref);

	onMount(() => {
		state.initialize();
		return () => state.destroy();
	});

	$effect(() => {
		if (state.lastMessageId && state.lastMessageId !== 'folio-opening') {
			state.chatEnd?.scrollIntoView({ behavior: 'smooth', block: 'end' });
		}
	});
</script>

<svelte:head><title>{state.folio.title} · {m.experience_title()}</title></svelte:head>

<main class="fixed inset-0 h-svh overflow-hidden bg-background text-foreground">
	<div class="fixed inset-0" aria-hidden="true">
		{#if state.folio.backgroundUrl && state.backgroundVisible}
			<img
				src={state.folio.backgroundUrl}
				alt=""
				class="size-full object-cover object-center"
				fetchpriority="high"
			/>
		{/if}
	</div>

	<ExperienceHeader
		folio={state.folio}
		backHref={localizedHref(`/folio/${state.folio.id}`)}
		isBusy={state.isBusy}
		accessActive={state.accessActive}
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
