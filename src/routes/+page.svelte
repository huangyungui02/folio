<script lang="ts">
	import { page } from '$app/state';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { m } from '$lib/paraglide/messages.js';
	import { Button } from '$lib/components/ui/button';
	import AuthDialog from '$lib/components/auth-dialog.svelte';
	import FolioCardGrid from '$lib/components/folio-card-grid.svelte';
	import FolioSidebar from '$lib/components/folio-sidebar.svelte';
	import MobileBottomNav from '$lib/components/mobile-bottom-nav.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let authOpen = $state(page.url.searchParams.get('auth') === 'sign-in');
	let selectedThemeId = $state<string | null>(null);
	let visibleFolios = $derived(
		selectedThemeId === null
			? data.content.folios
			: data.content.folios.filter((folio) =>
					folio.tags.some((theme) => theme.id === selectedThemeId)
				)
	);
</script>

<svelte:head>
	<title>Folio · Echoversa</title>
	<meta name="description" content={m.site_tagline()} />
</svelte:head>

<main class="min-h-screen bg-background text-foreground lg:h-screen lg:overflow-hidden">
	<div class="mx-auto flex min-h-screen w-full max-w-[1720px] lg:h-screen">
		<FolioSidebar user={data.user} active="explore" onunauthenticated={() => (authOpen = true)} />

		<section
			class="min-w-0 flex-1 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 lg:h-screen lg:overflow-y-auto lg:px-8 lg:py-6"
		>
			<section
				class="relative h-[300px] overflow-hidden rounded-2xl border border-border/40 bg-card/30 backdrop-blur-xs sm:h-[340px] lg:h-[360px]"
			>
				<img
					class="size-full object-cover object-center transition-transform duration-[10000ms] ease-out hover:scale-105"
					src="/folio/hero.jpg"
					alt="一道通向远方山海的门"
				/>
				<div
					class="absolute inset-0 bg-gradient-to-r from-background/95 via-background/65 to-transparent"
				></div>
				<div class="absolute left-7 top-1/2 z-10 max-w-[680px] -translate-y-1/2 sm:left-14">
					<h1
						class="max-w-2xl font-serif text-3xl font-semibold leading-tight tracking-normal sm:text-4xl lg:text-5xl"
					>
						{m.home_title()}
					</h1>
					<p
						class="mt-6 max-w-xl text-pretty text-base leading-7 tracking-normal text-muted-foreground sm:text-lg sm:leading-8"
					>
						{m.home_intro()}
					</p>
				</div>
			</section>

			<section class="mt-7" aria-labelledby="themes-heading">
				<h2 id="themes-heading" class="mb-4 font-serif text-2xl font-semibold">
					{m.home_topics()}
				</h2>
				<div class="flex gap-3 overflow-x-auto pb-2">
					<Button
						variant={selectedThemeId === null ? 'default' : 'outline'}
						aria-pressed={selectedThemeId === null}
						onclick={() => (selectedThemeId = null)}
						class="h-10 shrink-0 rounded-full border border-border/30 px-5 shadow-xs transition-all duration-300 hover:-translate-y-0.5"
					>
						{m.home_all()}
					</Button>
					{#each data.content.themes as theme (theme.id)}
						<Button
							variant={selectedThemeId === theme.id ? 'default' : 'outline'}
							aria-pressed={selectedThemeId === theme.id}
							onclick={() => (selectedThemeId = theme.id)}
							class="h-10 shrink-0 rounded-full border border-border/30 px-5 shadow-xs transition-all duration-300 hover:-translate-y-0.5"
						>
							{theme.label}
						</Button>
					{:else}
						<p class="py-2 text-sm text-muted-foreground">{m.home_empty_themes()}</p>
					{/each}
				</div>
			</section>

			<section id="folios" class="mt-5" aria-labelledby="folios-heading">
				<div class="mb-3 flex items-center justify-between">
					<h2 id="folios-heading" class="font-serif text-2xl font-semibold">{m.home_folios()}</h2>
					<Button variant="link" href="#folios" class="px-0"
						>{m.home_view_all()}<ArrowRight data-icon="inline-end" strokeWidth={1.7} /></Button
					>
				</div>
				<FolioCardGrid
					folios={visibleFolios}
					authenticated={Boolean(data.user)}
					emptyLabel={selectedThemeId === null
						? m.home_empty_folios()
						: m.home_empty_theme_folios()}
					onunauthenticated={() => (authOpen = true)}
				/>
			</section>
		</section>
	</div>
</main>

<MobileBottomNav user={data.user} active="explore" onunauthenticated={() => (authOpen = true)} />

{#if !data.user}
	<AuthDialog bind:open={authOpen} />
{/if}
