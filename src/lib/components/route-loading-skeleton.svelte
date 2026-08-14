<script lang="ts">
	import { navigating } from '$app/state';
	import { Skeleton } from '$lib/components/ui/skeleton';

	const routeId = $derived(navigating.to?.route.id ?? '');
	const isNavigating = $derived(
		Boolean(
			navigating.to &&
			`${navigating.from?.url.pathname}${navigating.from?.url.search}` !==
				`${navigating.to.url.pathname}${navigating.to.url.search}`
		)
	);
	const isExperience = $derived(routeId === '/folio/[id]/experience');
	const isFolio = $derived(routeId === '/folio/[id]');
	const isAccount = $derived(routeId === '/account');
	const sidebarPlaceholders = ['explore', 'bookmarks', 'history'];
	const themePlaceholders = ['all', 'theme-one', 'theme-two', 'theme-three'];
	const historyPlaceholders = [
		'run-one',
		'run-two',
		'run-three',
		'run-four',
		'run-five',
		'run-six'
	];

	function placeholderIds(prefix: string, count: number) {
		return Array.from({ length: count }, (_, index) => `${prefix}-${index + 1}`);
	}
</script>

{#snippet sidebar()}
	<aside
		class="hidden w-64 shrink-0 border-r bg-sidebar/90 px-8 py-10 lg:flex lg:h-screen lg:flex-col"
	>
		<div class="flex items-center gap-3">
			<Skeleton class="size-9 rounded-full" />
			<Skeleton class="h-7 w-28" />
		</div>
		<Skeleton class="mt-3 h-3 w-36" />
		<div class="mt-10 flex flex-col gap-3">
			{#each sidebarPlaceholders as placeholder (placeholder)}
				<Skeleton class="h-12 w-full rounded-xl" />
			{/each}
		</div>
		<div class="mt-auto flex items-center gap-3 border-t border-border/25 pt-5">
			<Skeleton class="size-9 rounded-full" />
			<Skeleton class="h-3 w-28" />
		</div>
	</aside>
{/snippet}

{#snippet cards(count: number = 6)}
	<div class="grid grid-cols-1 gap-3 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
		{#each placeholderIds('card', count) as placeholder (placeholder)}
			<div class="overflow-hidden rounded-xl border border-border/40 bg-card/60">
				<Skeleton class="aspect-[4/3] w-full rounded-none" />
				<div class="flex flex-col gap-3 p-5">
					<Skeleton class="h-6 w-2/3" />
					<Skeleton class="h-4 w-full" />
					<Skeleton class="h-4 w-4/5" />
				</div>
			</div>
		{/each}
	</div>
{/snippet}

{#snippet appPage()}
	<main class="min-h-screen bg-background text-foreground lg:h-screen lg:overflow-hidden">
		<div class="mx-auto flex min-h-screen w-full max-w-[1720px] lg:h-screen">
			{@render sidebar()}
			<section
				class="min-w-0 flex-1 px-4 pb-28 pt-10 sm:px-6 sm:pt-14 lg:h-screen lg:overflow-hidden lg:px-10 lg:py-12"
			>
				<div class="mx-auto w-full max-w-6xl">
					{#if routeId === '/'}
						<Skeleton class="hidden h-[360px] w-full rounded-2xl lg:block" />
						<div class="mt-7 flex flex-col gap-4">
							<Skeleton class="h-8 w-36" />
							<div class="flex gap-3">
								{#each themePlaceholders as placeholder (placeholder)}
									<Skeleton class="h-10 w-24 rounded-full" />
								{/each}
							</div>
							<Skeleton class="mt-2 h-8 w-28" />
							{@render cards(6)}
						</div>
					{:else}
						<div class="mb-9 flex flex-col gap-3">
							<Skeleton class="h-3 w-16" />
							<Skeleton class="h-10 w-44" />
						</div>
						{#if isAccount}
							<div class="mx-auto flex max-w-md flex-col gap-6">
								<Skeleton class="h-20 w-full rounded-2xl" />
								<Skeleton class="h-14 w-full rounded-2xl" />
								<Skeleton class="h-44 w-full rounded-2xl" />
								<Skeleton class="h-28 w-full rounded-2xl" />
							</div>
						{:else if routeId === '/history'}
							<div class="grid grid-cols-1 gap-3 xl:grid-cols-2">
								{#each historyPlaceholders as placeholder (placeholder)}
									<Skeleton class="h-32 w-full rounded-2xl" />
								{/each}
							</div>
						{:else}
							{@render cards(8)}
						{/if}
					{/if}
				</div>
			</section>
		</div>
	</main>
{/snippet}

{#snippet folioPage()}
	<main class="min-h-screen bg-background pb-24">
		<Skeleton class="h-[280px] w-full rounded-none sm:h-[360px] md:h-[420px] lg:h-[480px]" />
		<div class="relative mx-auto -mt-16 flex max-w-[800px] flex-col gap-6 px-6 sm:px-8">
			<Skeleton class="h-14 w-4/5" />
			<div class="flex gap-3">
				<Skeleton class="h-6 w-24 rounded-full" />
				<Skeleton class="h-6 w-20 rounded-full" />
			</div>
			<Skeleton class="mt-4 h-32 w-full rounded-2xl" />
			<Skeleton class="mt-3 h-7 w-32" />
			<div class="flex flex-col gap-3">
				<Skeleton class="h-4 w-full" />
				<Skeleton class="h-4 w-full" />
				<Skeleton class="h-4 w-5/6" />
			</div>
		</div>
	</main>
{/snippet}

{#snippet experiencePage()}
	<main class="fixed inset-0 bg-background px-5 py-6 sm:px-8">
		<header class="flex items-center justify-between">
			<Skeleton class="size-10 rounded-full" />
			<Skeleton class="h-7 w-36" />
			<Skeleton class="size-10 rounded-full" />
		</header>
		<div class="mx-auto flex h-[calc(100%-4rem)] max-w-3xl flex-col justify-end gap-5 pb-5">
			<Skeleton class="h-20 w-4/5 rounded-2xl" />
			<Skeleton class="ml-auto h-16 w-2/3 rounded-2xl" />
			<Skeleton class="h-24 w-5/6 rounded-2xl" />
			<Skeleton class="mt-4 h-14 w-full rounded-full" />
		</div>
	</main>
{/snippet}

{#if isNavigating}
	<div
		class="fixed inset-0 z-50 overflow-hidden bg-background"
		role="status"
		aria-live="polite"
		aria-label="Loading page"
	>
		<Skeleton class="absolute inset-x-0 top-0 z-10 h-0.5 rounded-none" />
		{#if isExperience}
			{@render experiencePage()}
		{:else if isFolio}
			{@render folioPage()}
		{:else}
			{@render appPage()}
		{/if}
		<span class="sr-only">Loading page</span>
	</div>
{/if}
