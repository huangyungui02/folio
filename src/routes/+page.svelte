<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Clock from '@lucide/svelte/icons/clock';
	import House from '@lucide/svelte/icons/house';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import LogOut from '@lucide/svelte/icons/log-out';
	import Menu from '@lucide/svelte/icons/menu';
	import UserRound from '@lucide/svelte/icons/user-round';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Separator } from '$lib/components/ui/separator';
	import LanguageToggle from '$lib/components/language-toggle.svelte';
	import ThemeToggle from '$lib/components/theme-toggle.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const accountLabel = $derived(data.user?.email ?? m.account_sign_in());
	const accountInitial = $derived((data.user?.email?.[0] ?? 'F').toUpperCase());
	const localizedHref = (path: string) => resolve(localizeHref(path) as Pathname);
	const navItems = [
		{ label: m.nav_wander(), icon: House, active: true },
		{ label: m.nav_soulers(), icon: UserRound },
		{ label: m.nav_themes(), icon: LayoutGrid },
		{ label: m.nav_bookmarks(), icon: Bookmark },
		{ label: m.nav_continue(), icon: Clock }
	];
</script>

<svelte:head>
	<title>Folio · Echoversa</title>
	<meta name="description" content={m.site_tagline()} />
</svelte:head>

<main class="min-h-screen bg-background text-foreground lg:h-screen lg:overflow-hidden">
	<div class="mx-auto flex min-h-screen w-full max-w-[1720px] lg:h-screen">
		<aside
			class="hidden w-64 shrink-0 border-r bg-sidebar/90 px-8 py-10 lg:flex lg:h-screen lg:flex-col lg:overflow-hidden"
		>
			<a class="folio-serif text-4xl font-semibold tracking-normal" href={localizedHref('/')}
				>Folio</a
			>
			<p class="mt-8 max-w-36 text-base leading-8 text-muted-foreground">{m.site_tagline()}</p>

			<nav class="mt-12 flex flex-col gap-2" aria-label="Folio">
				{#each navItems as item (item.label)}
					{@const Icon = item.icon}
					<a
						class={[
							'flex h-12 items-center gap-4 rounded-xl px-4 text-[15px] transition-colors',
							item.active
								? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm'
								: 'text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground'
						]}
						href={localizedHref('/')}
					>
						<Icon strokeWidth={1.7} />
						<span>{item.label}</span>
					</a>
				{/each}
			</nav>

			<Separator class="mt-auto" />
			<div class="mt-5 flex items-center gap-2">
				<Button
					class="min-w-0 flex-1 justify-start px-1"
					variant="ghost"
					href={data.user ? undefined : localizedHref('/login')}
				>
					<Avatar.Root class="size-10">
						<Avatar.Fallback>{accountInitial}</Avatar.Fallback>
					</Avatar.Root>
					<span class="truncate text-sm font-medium">{accountLabel}</span>
				</Button>
				{#if data.user}
					<form method="POST" action="/auth/signout">
						<Button type="submit" variant="ghost" size="icon-sm" aria-label={m.account_sign_out()}
							><LogOut /></Button
						>
					</form>
				{/if}
				<LanguageToggle />
				<ThemeToggle />
			</div>
		</aside>

		<section
			class="min-w-0 flex-1 px-4 py-4 sm:px-6 lg:h-screen lg:overflow-y-auto lg:px-8 lg:py-6"
		>
			<header
				class="mb-4 flex h-14 items-center justify-between rounded-xl border bg-card/80 px-4 backdrop-blur lg:hidden"
			>
				<a class="folio-serif text-3xl font-semibold" href={localizedHref('/')}>Folio</a>
				<div class="flex items-center gap-2">
					{#if data.user}
						<Avatar.Root class="size-8"
							><Avatar.Fallback>{accountInitial}</Avatar.Fallback></Avatar.Root
						>
					{:else}
						<Button variant="ghost" size="sm" href={localizedHref('/login')}
							>{m.account_sign_in()}</Button
						>
					{/if}
					<Button variant="ghost" size="icon-sm" aria-label={m.nav_themes()}><Menu /></Button>
				</div>
			</header>

			<section
				class="hero-panel relative overflow-hidden rounded-2xl border border-border/40 bg-card/30 backdrop-blur-xs"
			>
				<img
					class="size-full object-cover object-center transition-transform duration-[10000ms] ease-out hover:scale-105"
					src="/folio/hero.jpg"
					alt="一道通向远方山海的门"
				/>
				<div
					class="absolute inset-0 bg-gradient-to-r from-background/95 via-background/52 to-transparent"
				></div>
				<div class="absolute left-7 top-1/2 z-10 max-w-[440px] -translate-y-1/2 sm:left-14">
					<h1
						class="folio-serif text-6xl font-semibold leading-none tracking-normal sm:text-7xl lg:text-8xl"
					>
						{m.home_title()}
					</h1>
					<p
						class="mt-6 whitespace-pre-line text-xl leading-9 tracking-normal text-muted-foreground sm:text-2xl"
					>
						{m.home_intro()}
					</p>
					<Button
						class="mt-8 rounded-full px-7 shadow-sm transition-all hover:scale-[1.02]"
						size="lg"
						href="#folios"
					>
						{m.home_explore()}<ArrowRight data-icon="inline-end" />
					</Button>
				</div>
			</section>

			<section class="mt-7" aria-labelledby="themes-heading">
				<h2 id="themes-heading" class="folio-serif mb-4 text-2xl font-semibold">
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
					<h2 id="folios-heading" class="folio-serif text-2xl font-semibold">{m.home_folios()}</h2>
					<Button variant="link" href="#folios" class="px-0"
						>{m.home_view_all()}<ArrowRight data-icon="inline-end" strokeWidth={1.7} /></Button
					>
				</div>
				<div class="grid justify-center gap-5 grid-cols-[repeat(auto-fit,minmax(170px,220px))]">
					{#each data.content.folios as folio (folio.id)}
						<Card.Root
							class="group overflow-hidden rounded-xl border border-border/40 bg-card/60 py-0 backdrop-blur-xs transition-all duration-300 hover:-translate-y-1 hover:border-border/70 hover:shadow-md"
						>
							<a
								class="block focus-visible:outline-none"
								href={localizedHref(`/folio/${folio.id}`)}
							>
								<div class="relative aspect-square w-full overflow-hidden bg-muted">
									{#if folio.coverUrl}<img
											src={folio.coverUrl}
											alt={folio.title}
											class="size-full object-cover transition-transform duration-500 group-hover:scale-105"
										/>{:else}<div
											class="flex size-full items-center justify-center bg-secondary/40 px-6 text-center"
										>
											<span class="folio-serif text-2xl text-muted-foreground">{folio.title}</span>
										</div>{/if}
									<span
										class="absolute right-3 top-3 inline-flex size-9 items-center justify-center rounded-full bg-background/75 text-foreground shadow-xs backdrop-blur"
										><Bookmark /></span
									>
								</div>
								<Card.Content class="pb-5 pt-4"
									><h3 class="folio-serif text-xl font-semibold leading-7">{folio.title}</h3>
									{#if folio.subtitle}<p
											class="mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground"
										>
											{folio.subtitle}
										</p>{/if}{#if folio.tags.length}<div class="mt-4 flex flex-wrap gap-2">
											{#each folio.tags as tag (tag)}<Badge
													variant="secondary"
													class="rounded-full border border-border/10 bg-secondary/50 px-2 py-0.5 text-[11px]"
													>{tag}</Badge
												>{/each}
										</div>{/if}</Card.Content
								>
							</a>
						</Card.Root>
					{:else}<p
							class="col-span-full rounded-xl border border-dashed bg-card/40 p-8 text-center text-sm text-muted-foreground"
						>
							{m.home_empty_folios()}
						</p>{/each}
				</div>
			</section>

			<section class="mt-8 pb-8" aria-labelledby="thinkers-heading">
				<div class="mb-5 flex items-center justify-between">
					<h2 id="thinkers-heading" class="folio-serif text-2xl font-semibold">
						{m.home_thinkers()}
					</h2>
					<Button variant="link" href="#thinkers-heading" class="px-0"
						>{m.home_view_all()}<ArrowRight data-icon="inline-end" strokeWidth={1.7} /></Button
					>
				</div>
				<div class="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
					{#each data.content.soulers as souler (souler.id)}
						<article
							class="group block min-w-0 transition-transform duration-300 hover:-translate-y-1"
						>
							<div
								class="relative aspect-[3/4] h-40 overflow-hidden rounded-2xl border border-border/50 bg-muted shadow-sm"
							>
								{#if souler.avatarUrl}<img
										src={souler.avatarUrl}
										alt={souler.name}
										class="size-full object-cover grayscale transition-all duration-500 group-hover:scale-105 group-hover:grayscale-0"
									/>{:else}<div
										class="flex size-full items-center justify-center text-2xl text-muted-foreground"
									>
										{souler.initials}
									</div>{/if}
							</div>
							<h3 class="mt-4 text-base font-medium transition-colors group-hover:text-primary">
								{souler.name}
							</h3>
							{#if souler.introduction}<p
									class="mt-2 line-clamp-2 text-xs leading-5 text-muted-foreground"
								>
									{souler.introduction}
								</p>{/if}
						</article>
					{:else}<p class="text-sm text-muted-foreground">{m.home_empty_soulers()}</p>{/each}
				</div>
			</section>
		</section>
	</div>
</main>

<style>
	.folio-serif {
		font-family: var(--font-serif), Georgia, 'Times New Roman', serif;
	}
	.hero-panel {
		height: 320px;
	}
	@media (min-width: 640px) {
		.hero-panel {
			height: 380px;
		}
	}
	@media (min-width: 1024px) {
		.hero-panel {
			height: 430px;
		}
	}
</style>
