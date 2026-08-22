<script lang="ts">
	import { Skeleton } from '$lib/components/ui/skeleton';

	let {
		page
	}: {
		page: 'explore' | 'bookmarks' | 'history' | 'account';
	} = $props();

	const exploreCards = [
		'explore-1',
		'explore-2',
		'explore-3',
		'explore-4',
		'explore-5',
		'explore-6'
	];
	const bookmarkCards = [
		'bookmark-1',
		'bookmark-2',
		'bookmark-3',
		'bookmark-4',
		'bookmark-5',
		'bookmark-6',
		'bookmark-7',
		'bookmark-8'
	];
	const historyRows = [
		'history-1',
		'history-2',
		'history-3',
		'history-4',
		'history-5',
		'history-6'
	];
	const topicPills = [
		{ id: 'all', widthClass: 'w-20' },
		{ id: 'topic-1', widthClass: 'w-24' },
		{ id: 'topic-2', widthClass: 'w-20' },
		{ id: 'topic-3', widthClass: 'w-28' },
		{ id: 'topic-4', widthClass: 'w-24' }
	];
	const preferenceRows = ['access-code', 'language', 'theme'];
	const legalRows = ['privacy', 'terms'];
</script>

{#snippet pageHeading()}
	<header class="mb-7 px-1 sm:mb-9">
		<Skeleton class="h-3 w-12 rounded-full" />
		<Skeleton class="mt-3 h-10 w-36 rounded-lg" />
	</header>
{/snippet}

{#snippet folioCards(columns: 'default' | 'bookmarks')}
	{@const cards = columns === 'bookmarks' ? bookmarkCards : exploreCards}
	<div
		class={[
			'grid gap-3 sm:gap-5',
			columns === 'bookmarks'
				? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
				: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
		]}
	>
		{#each cards as card (card)}
			<div class="overflow-hidden rounded-xl border border-border/40 bg-card/40">
				<Skeleton class="aspect-[4/3] w-full rounded-none" />
				<div class="flex flex-col gap-2.5 px-6 pb-5 pt-4">
					<Skeleton class="h-6 w-2/3" />
					<Skeleton class="h-4 w-full" />
					<Skeleton class="h-4 w-4/5" />
				</div>
			</div>
		{/each}
	</div>
{/snippet}

{#if page === 'explore'}
	<section
		class="min-w-0 flex-1 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 lg:h-screen lg:overflow-hidden lg:px-8 lg:py-6"
		aria-busy="true"
		aria-label="Loading page"
	>
		<Skeleton class="hidden h-[360px] w-full rounded-2xl lg:block" />

		<div class="lg:mt-7">
			<Skeleton class="mb-4 h-8 w-28" />
			<div class="flex gap-3 overflow-hidden pb-2">
				{#each topicPills as pill (pill.id)}
					<Skeleton class={['h-10 shrink-0 rounded-full', pill.widthClass]} />
				{/each}
			</div>
		</div>

		<div class="mt-5">
			<Skeleton class="mb-3 h-8 w-24" />
			{@render folioCards('default')}
		</div>
	</section>
{:else if page === 'bookmarks'}
	<section
		class="min-w-0 flex-1 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-10 sm:px-6 sm:pt-14 lg:h-screen lg:overflow-hidden lg:px-10 lg:py-12"
		aria-busy="true"
		aria-label="Loading page"
	>
		<div class="mx-auto w-full max-w-6xl">
			{@render pageHeading()}
			{@render folioCards('bookmarks')}
		</div>
	</section>
{:else if page === 'history'}
	<section
		class="min-w-0 flex-1 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-10 sm:px-6 sm:pt-14 lg:h-screen lg:overflow-hidden lg:px-10 lg:py-12"
		aria-busy="true"
		aria-label="Loading page"
	>
		<div class="mx-auto w-full max-w-5xl">
			{@render pageHeading()}
			<div class="grid grid-cols-1 gap-3 xl:grid-cols-2">
				{#each historyRows as row (row)}
					<div class="flex gap-3 rounded-2xl border border-border/45 bg-card/25 p-3">
						<Skeleton class="aspect-[4/3] w-28 shrink-0 rounded-xl sm:w-36" />
						<div class="flex min-w-0 flex-1 flex-col gap-2 py-0.5">
							<Skeleton class="h-6 w-2/3" />
							<Skeleton class="h-4 w-full" />
							<Skeleton class="h-3 w-1/2" />
							<div class="mt-auto flex justify-between gap-3 pt-3">
								<Skeleton class="h-3 w-20" />
								<Skeleton class="h-3 w-14" />
							</div>
						</div>
					</div>
				{/each}
			</div>
		</div>
	</section>
{:else}
	<section
		class="flex min-h-screen min-w-0 flex-1 flex-col px-5 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-12 sm:px-8 sm:pt-16 lg:h-screen lg:min-h-0 lg:overflow-hidden lg:px-12 lg:py-16"
		aria-busy="true"
		aria-label="Loading page"
	>
		<div class="mx-auto flex w-full max-w-md flex-1 flex-col">
			<div class="mb-6 flex items-center gap-4 rounded-2xl border border-border/30 bg-card/30 p-4">
				<Skeleton class="size-11 shrink-0 rounded-full" />
				<Skeleton class="h-4 w-48" />
			</div>
			<Skeleton class="mb-6 h-14 w-full rounded-2xl" />
			<div
				class="flex flex-col gap-px overflow-hidden rounded-2xl border border-border/30 bg-card/30 p-px"
			>
				{#each preferenceRows as row (row)}
					<Skeleton class="h-14 w-full rounded-none" />
				{/each}
			</div>
			<div
				class="mt-6 flex flex-col gap-px overflow-hidden rounded-2xl border border-border/30 bg-card/30 p-px"
			>
				{#each legalRows as row (row)}
					<Skeleton class="h-14 w-full rounded-none" />
				{/each}
			</div>
		</div>
	</section>
{/if}
