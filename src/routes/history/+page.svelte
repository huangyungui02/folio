<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import History from '@lucide/svelte/icons/history';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import FolioSidebar from '$lib/components/folio-sidebar.svelte';
	import MobileBottomNav from '$lib/components/mobile-bottom-nav.svelte';
	import { onMount } from 'svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let relativeTimeFormatter = $state.raw<Intl.RelativeTimeFormat | null>(null);
	const relativeTimeUnits = ['second', 'minute', 'hour', 'day', 'week', 'month', 'year'] as const;
	const relativeTimeDivisors = [60, 60, 24, 7, 4.345, 12] as const;

	onMount(() => {
		relativeTimeFormatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
	});

	function formatHistoryTime(value: string) {
		if (!relativeTimeFormatter) return '';
		let amount = (new Date(value).getTime() - Date.now()) / 1000;
		let unit = 0;
		while (unit < relativeTimeDivisors.length && Math.abs(amount) >= relativeTimeDivisors[unit]) {
			amount /= relativeTimeDivisors[unit];
			unit += 1;
		}
		return relativeTimeFormatter.format(Math.round(amount), relativeTimeUnits[unit]);
	}

	function formatTurnCount(value: number) {
		return `${value} ${m.experience_turn_unit()}`;
	}

	function experienceHref(folioId: string, runId: string) {
		return resolve(localizeHref(`/folio/${folioId}/experience?run=${runId}`) as Pathname);
	}
</script>

<svelte:head>
	<title>{m.nav_history()} · Folio</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<main class="min-h-screen bg-background text-foreground lg:h-screen lg:overflow-hidden">
	<div class="mx-auto flex min-h-screen w-full max-w-[1720px] lg:h-screen">
		<FolioSidebar user={data.user} active="history" onunauthenticated={() => {}} />

		<section
			class="min-w-0 flex-1 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-10 sm:px-6 sm:pt-14 lg:h-screen lg:overflow-y-auto lg:px-10 lg:py-12"
		>
			<div class="mx-auto w-full max-w-5xl">
				<header class="mb-7 px-1 sm:mb-9">
					<p class="text-xs uppercase tracking-[0.24em] text-muted-foreground/70">Folio</p>
					<h1 class="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
						{m.nav_history()}
					</h1>
				</header>

				{#if data.history.length}
					<div class="grid grid-cols-1 gap-3 xl:grid-cols-2">
						{#each data.history as run (run.id)}
							<a
								href={experienceHref(run.folioId, run.id)}
								class="group flex min-w-0 items-stretch gap-3 overflow-hidden rounded-2xl border border-border/45 bg-card/25 p-3 shadow-none transition-all duration-300 hover:-translate-y-0.5 hover:border-border/80 hover:bg-card/55 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
							>
								<span
									class="relative aspect-[4/3] w-28 shrink-0 self-start overflow-hidden rounded-xl bg-muted sm:w-36"
								>
									{#if run.coverUrl}
										<img
											src={run.coverUrl}
											alt=""
											loading="lazy"
											class="size-full object-cover opacity-90 transition duration-700 group-hover:scale-[1.035] group-hover:opacity-100"
										/>
									{:else}
										<span
											class="flex size-full items-center justify-center bg-gradient-to-br from-muted to-secondary font-serif text-2xl text-muted-foreground/40"
											aria-hidden="true"
										>
											{run.title.slice(0, 1)}
										</span>
									{/if}
								</span>

								<span class="flex min-w-0 flex-1 flex-col py-0.5">
									<span
										class="line-clamp-1 font-serif text-base font-medium tracking-[0.01em] text-foreground sm:text-lg"
									>
										{run.title}
									</span>
									{#if run.state}
										<span
											class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm"
										>
											{run.state}
										</span>
									{/if}
									<span
										class="mt-auto flex items-center justify-between gap-3 pt-3 text-[11px] tracking-wide text-muted-foreground/75 sm:text-xs"
									>
										<time datetime={run.updatedAt}>{formatHistoryTime(run.updatedAt)}</time>
										<span>{formatTurnCount(run.turnCount)}</span>
									</span>
								</span>
							</a>
						{/each}
					</div>
				{:else}
					<div
						class="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-border/50 bg-card/15 px-6 text-center"
					>
						<History class="size-7 text-muted-foreground/35" strokeWidth={1.4} />
						<p class="mt-4 font-serif text-lg text-muted-foreground">
							{m.experience_history_empty()}
						</p>
					</div>
				{/if}
			</div>
		</section>
	</div>
</main>

<MobileBottomNav user={data.user} active="history" onunauthenticated={() => {}} />
