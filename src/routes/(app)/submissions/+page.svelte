<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import FilePenLine from '@lucide/svelte/icons/file-pen-line';
	import Plus from '@lucide/svelte/icons/plus';
	import { onMount } from 'svelte';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Empty from '$lib/components/ui/empty';
	import { getLocale, localizeHref } from '$lib/paraglide/runtime';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let relativeTimeFormatter = $state.raw<Intl.RelativeTimeFormat | null>(null);
	const relativeTimeUnits = ['second', 'minute', 'hour', 'day', 'week', 'month', 'year'] as const;
	const relativeTimeDivisors = [60, 60, 24, 7, 4.345, 12] as const;

	const statusLabel = {
		draft: m.submission_draft,
		submitted: m.submission_submitted,
		approved: m.submission_approved,
		rejected: m.submission_rejected
	} as const;

	onMount(() => {
		relativeTimeFormatter = new Intl.RelativeTimeFormat(getLocale(), { numeric: 'auto' });
	});

	function translation(submission: PageData['submissions'][number]) {
		return (
			submission.translations[submission.primaryLocale] ?? Object.values(submission.translations)[0]
		);
	}

	function formatRelativeTime(value: Date | string) {
		if (!relativeTimeFormatter) return '';
		let amount = (new Date(value).getTime() - Date.now()) / 1000;
		let unit = 0;
		while (unit < relativeTimeDivisors.length && Math.abs(amount) >= relativeTimeDivisors[unit]) {
			amount /= relativeTimeDivisors[unit];
			unit += 1;
		}
		return relativeTimeFormatter.format(Math.round(amount), relativeTimeUnits[unit]);
	}
</script>

<svelte:head>
	<title>{m.submission_my()} · Folio</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section
	class="min-w-0 flex-1 px-4 pt-10 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-14 lg:h-screen lg:overflow-y-auto lg:px-10 lg:py-12"
>
	<div class="mx-auto w-full max-w-5xl">
		<header class="mb-7 flex flex-wrap items-end justify-between gap-5 px-1 sm:mb-9">
			<div>
				<p class="text-xs tracking-[0.24em] text-muted-foreground/70 uppercase">
					{m.submission_your_work()}
				</p>
				<h1 class="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
					{m.submission_my()}
				</h1>
			</div>
			<Button href={resolve(localizeHref('/submissions/new') as Pathname)}>
				<Plus data-icon="inline-start" />{m.submission_new()}
			</Button>
		</header>

		{#if data.submissions.length}
			<div class="flex flex-col gap-3">
				{#each data.submissions as submission (submission.id)}
					{@const content = translation(submission)}
					<a
						href={resolve(localizeHref(`/submissions/${submission.id}`) as Pathname)}
						class="group flex min-w-0 items-stretch gap-3 overflow-hidden rounded-2xl border border-border/45 bg-card/25 p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-border/80 hover:bg-card/55 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:gap-5"
					>
						<span
							class="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-xl bg-muted sm:w-40"
						>
							{#if submission.imageLandscapeUrl}
								<img
									src={submission.imageLandscapeUrl}
									alt=""
									loading="lazy"
									class="size-full object-cover opacity-90 transition duration-700 group-hover:scale-[1.035] group-hover:opacity-100"
								/>
							{:else}
								<span
									class="flex size-full items-center justify-center bg-gradient-to-br from-muted to-secondary font-serif text-3xl text-muted-foreground/35"
									aria-hidden="true"
								>
									{content?.title.slice(0, 1) ?? 'F'}
								</span>
							{/if}
						</span>

						<span class="flex min-w-0 flex-1 flex-col py-0.5 sm:py-1">
							<span
								class="line-clamp-1 font-serif text-base font-medium tracking-[0.01em] sm:text-xl"
							>
								{content?.title ?? m.submission_untitled()}
							</span>
							<span
								class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm"
							>
								{content?.subtitle ?? m.submission_no_subtitle()}
							</span>
							<span
								class="mt-auto flex items-center justify-between gap-3 pt-3 text-[11px] text-muted-foreground/75 sm:text-xs"
							>
								<span class="flex items-center gap-2">
									<Badge variant="secondary">{statusLabel[submission.status]()}</Badge>
									{#if submission.folio?.isPublic}<Badge variant="outline"
											>{m.submission_published()}</Badge
										>{/if}
								</span>
								<time datetime={new Date(submission.updatedAt).toISOString()}>
									{formatRelativeTime(submission.updatedAt)}
								</time>
							</span>
						</span>
					</a>
				{/each}
			</div>
		{:else}
			<Empty.Root class="min-h-80 border border-dashed border-border/50 bg-card/15">
				<Empty.Header>
					<Empty.Media variant="icon"><FilePenLine /></Empty.Media>
					<Empty.Title>{m.submission_empty()}</Empty.Title>
				</Empty.Header>
				<Empty.Content>
					<Button href={resolve(localizeHref('/submissions/new') as Pathname)}>
						<Plus data-icon="inline-start" />{m.submission_new()}
					</Button>
				</Empty.Content>
			</Empty.Root>
		{/if}
	</div>
</section>
