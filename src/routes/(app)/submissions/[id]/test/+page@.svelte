<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import ExperienceConversation from '$lib/components/experience-conversation.svelte';
	import { localizeHref } from '$lib/paraglide/runtime';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';
	import SubmissionTestHeader from './submission-test-header.svelte';
	import { SubmissionTestState } from './submission-test-state.svelte';

	let { data }: PageProps = $props();
	const localizedHref = (path: string) => resolve(localizeHref(path) as Pathname);
	// The test intentionally uses a fresh in-memory snapshot for this page lifetime.
	// svelte-ignore state_referenced_locally
	const state = new SubmissionTestState(data.folio, data.test, localizedHref);

	onMount(() => {
		state.initialize();
		return () => state.destroy();
	});

	$effect(() => {
		if (state.lastMessageId) state.chatEnd?.scrollIntoView({ behavior: 'smooth', block: 'end' });
	});
</script>

<svelte:head>
	<title>{state.folio.title}</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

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

	<SubmissionTestHeader
		folio={state.folio}
		isBusy={state.isBusy}
		bind:backgroundVisible={state.backgroundVisible}
		onRestart={() => state.restart()}
	/>
	<ExperienceConversation {state} accountHref={localizedHref('/account')} />
</main>
