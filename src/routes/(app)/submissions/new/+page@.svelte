<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import BackButton from '$lib/components/back-button.svelte';
	import FolioPageHeader from '$lib/components/folio-page-header.svelte';
	import FolioSubmissionForm from '../folio-submission-form.svelte';
	import { localizeHref } from '$lib/paraglide/runtime';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const submissionsHref = resolve(localizeHref('/submissions') as Pathname);

	const submission = $derived({
		primaryLocale: data.primaryLocale,
		translations: {},
		themes: [],
		instructions: '',
		relatedPerson: null,
		publishOnApproval: true,
		imageLandscapeUrl: null,
		imagePortraitUrl: null,
		bgmUrl: null
	});
</script>

<svelte:head>
	<title>{m.submission_new()} · Folio</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<main class="h-svh overflow-y-auto overscroll-contain pt-28 pb-28 lg:pb-12">
	<FolioPageHeader>
		<div class="flex min-w-0 items-center gap-4">
			<BackButton
				fallbackHref={submissionsHref}
				variant="glass"
				size="icon"
				class="rounded-full"
				aria-label={m.submission_back()}
			/>
			<h1 class="truncate font-serif text-lg font-normal tracking-widest text-foreground/90">
				{m.submission_untitled()}
			</h1>
		</div>
	</FolioPageHeader>

	<div class="mx-auto w-full max-w-4xl px-5 sm:px-8 lg:px-12">
		<FolioSubmissionForm {submission} />
	</div>
</main>
