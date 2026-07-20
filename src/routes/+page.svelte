<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Pathname } from '$app/types';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Menu from '@lucide/svelte/icons/menu';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Button } from '$lib/components/ui/button';
	import AuthDialog from '$lib/components/auth-dialog.svelte';
	import FolioCardGrid from '$lib/components/folio-card-grid.svelte';
	import FolioMark from '$lib/components/folio-mark.svelte';
	import FolioSidebar from '$lib/components/folio-sidebar.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let authOpen = $state(page.url.searchParams.get('auth') === 'sign-in');

	const accountInitial = $derived((data.user?.email?.[0] ?? 'F').toUpperCase());
</script>

<svelte:head>
	<title>Folio · Echoversa</title>
	<meta name="description" content={m.site_tagline()} />
</svelte:head>

<main class="min-h-screen bg-background text-foreground lg:h-screen lg:overflow-hidden">
	<div class="mx-auto flex min-h-screen w-full max-w-[1720px] lg:h-screen">
		<FolioSidebar user={data.user} active="explore" onunauthenticated={() => (authOpen = true)} />

		<section
			class="min-w-0 flex-1 px-4 py-4 sm:px-6 lg:h-screen lg:overflow-y-auto lg:px-8 lg:py-6"
		>
			<header
				class="mb-4 flex h-14 items-center justify-between rounded-xl border bg-card/80 px-4 backdrop-blur lg:hidden"
			>
				<a
					class="flex items-center gap-2.5 font-serif text-3xl font-semibold"
					href={resolve(localizeHref('/') as Pathname)}
				>
					<span class="size-8 p-0.5 text-foreground">
						<FolioMark />
					</span>
					<span>Folio</span></a
				>
				<div class="flex items-center gap-2">
					{#if data.user}
						<Avatar.Root class="size-8"
							><Avatar.Fallback>{accountInitial}</Avatar.Fallback></Avatar.Root
						>
					{:else}
						<Button variant="ghost" size="sm" onclick={() => (authOpen = true)}
							>{m.account_sign_in()}</Button
						>
					{/if}
					<Button variant="glass" size="icon-sm" class="rounded-full" aria-label={m.nav_menu()}
						><Menu /></Button
					>
				</div>
			</header>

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
					{#each data.content.themes as theme (theme.id)}
						<Button
							variant="secondary"
							class="h-10 shrink-0 rounded-full border border-border/30 bg-secondary/40 px-5 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:bg-secondary/80"
							>{theme.label}</Button
						>
					{:else}
						<p class="py-2 text-sm text-muted-foreground">{m.home_empty_themes()}</p>
					{/each}
					{#if data.content.themes.length > 0}
						<Button
							variant="outline"
							class="h-10 shrink-0 rounded-full border border-border/30 px-5 shadow-xs transition-all duration-300 hover:-translate-y-0.5"
							><span>{m.home_more()}</span><ChevronDown
								data-icon="inline-end"
								strokeWidth={1.7}
							/></Button
						>
					{/if}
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
					folios={data.content.folios}
					authenticated={Boolean(data.user)}
					emptyLabel={m.home_empty_folios()}
					onunauthenticated={() => (authOpen = true)}
				/>
			</section>
		</section>
	</div>
</main>

{#if !data.user}
	<AuthDialog bind:open={authOpen} />
{/if}
