<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import FolioSubmissionForm from '$lib/components/folio-submission-form.svelte';
	import { Button } from '$lib/components/ui/button';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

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
	<title>新建投稿 · Folio</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section
	class="min-w-0 flex-1 overflow-y-auto px-5 pt-8 pb-28 sm:px-8 lg:h-screen lg:min-h-0 lg:overscroll-contain lg:px-12 lg:py-12"
>
	<div class="mx-auto w-full max-w-4xl">
		<Button href={resolve('/submissions')} variant="ghost" class="-ml-2 text-muted-foreground">
			<ArrowLeft data-icon="inline-start" />返回投稿
		</Button>

		<header class="mt-7 mb-9">
			<h1 class="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">新建投稿</h1>
		</header>

		<FolioSubmissionForm {submission} />
	</div>
</section>
