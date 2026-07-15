<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Compass from '@lucide/svelte/icons/compass';
	import Footprints from '@lucide/svelte/icons/footprints';
	import LogOut from '@lucide/svelte/icons/log-out';
	import Menu from '@lucide/svelte/icons/menu';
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
		{ label: m.nav_explore(), icon: Compass, active: true },
		{ label: m.nav_bookmarks(), icon: Bookmark },
		{ label: m.nav_footprints(), icon: Footprints }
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
			<a
				class="font-serif text-4xl font-semibold tracking-normal"
				href={resolve(localizeHref('/') as Pathname)}>Folio</a
			>
			<p class="mt-8 max-w-44 text-base leading-8 text-muted-foreground">{m.site_tagline()}</p>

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
						href={resolve(localizeHref('/') as Pathname)}
					>
						<Icon strokeWidth={1.7} />
						<span>{item.label}</span>
					</a>
				{/each}
			</nav>

			<Separator class="mt-auto" />
			<div class="mt-5 flex flex-col gap-3">
				<div class="flex min-w-0 items-center gap-3 rounded-xl border bg-card/50 p-2.5 shadow-xs">
					{#if data.user}
						<Avatar.Root class="size-10">
							<Avatar.Fallback>{accountInitial}</Avatar.Fallback>
						</Avatar.Root>
						<span class="min-w-0 flex-1 truncate text-sm font-medium">{accountLabel}</span>
						<form method="POST" action="/auth/signout">
							<Button type="submit" variant="ghost" size="icon-sm" aria-label={m.account_sign_out()}
								><LogOut /></Button
							>
						</form>
					{:else}
						<Button class="w-full justify-start" variant="ghost" href={localizedHref('/login')}>
							<Avatar.Root class="size-10">
								<Avatar.Fallback>{accountInitial}</Avatar.Fallback>
							</Avatar.Root>
							<span class="text-sm font-medium">{accountLabel}</span>
						</Button>
					{/if}
				</div>
				<div class="grid grid-cols-2 gap-2">
					<LanguageToggle showLabel />
					<ThemeToggle showLabel />
				</div>
			</div>
		</aside>

		<section
			class="min-w-0 flex-1 px-4 py-4 sm:px-6 lg:h-screen lg:overflow-y-auto lg:px-8 lg:py-6"
		>
			<header
				class="mb-4 flex h-14 items-center justify-between rounded-xl border bg-card/80 px-4 backdrop-blur lg:hidden"
			>
				<a class="font-serif text-3xl font-semibold" href={resolve(localizeHref('/') as Pathname)}
					>Folio</a
				>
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
					<Button variant="ghost" size="icon-sm" aria-label={m.nav_menu()}><Menu /></Button>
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
				<div
					class="absolute left-7 top-1/2 z-10 max-w-[680px] -translate-y-1/2 sm:left-14"
				>
					<h1
						class="max-w-2xl font-serif text-3xl font-semibold leading-tight tracking-normal sm:text-4xl lg:text-5xl"
					>
						{m.home_title()}
					</h1>
					<p
						class="mt-6 max-w-xl whitespace-pre-line text-base leading-7 tracking-normal text-muted-foreground sm:text-lg sm:leading-8"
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
				<div
					class="grid grid-cols-1 justify-center gap-6 sm:grid-cols-[repeat(auto-fit,minmax(280px,320px))]"
				>
					{#each data.content.folios as folio (folio.id)}
						<Card.Root
							class="group overflow-hidden rounded-xl border border-border/40 bg-card/60 py-0 backdrop-blur-xs transition-all duration-300 hover:-translate-y-1 hover:border-border/70 hover:shadow-md"
						>
							<a
								class="block focus-visible:outline-none"
								href={resolve(localizeHref(`/folio/${folio.id}`) as Pathname)}
							>
								<div class="relative aspect-4/3 w-full overflow-hidden bg-muted">
									{#if folio.coverUrl}<img
											src={folio.coverUrl}
											alt={folio.title}
											class="size-full object-cover transition-transform duration-500 group-hover:scale-105"
										/>{:else}<div
											class="flex size-full items-center justify-center bg-secondary/40 px-6 text-center"
										>
											<span class="font-serif text-2xl text-muted-foreground">{folio.title}</span>
										</div>{/if}
									<span
										class="absolute right-3 top-3 inline-flex size-9 items-center justify-center rounded-full bg-background/75 text-foreground shadow-xs backdrop-blur"
										><Bookmark /></span
									>
								</div>
								<Card.Content class="pb-5 pt-4"
									><h3 class="truncate font-serif text-xl font-semibold leading-7">
										{folio.title}
									</h3>
									{#if folio.subtitle}<p
											class="mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground"
										>
											{folio.subtitle}
										</p>{/if}{#if folio.tags.length}<div
											class="mt-4 flex flex-nowrap gap-2 overflow-hidden"
										>
											{#each folio.tags as tag (tag)}<Badge
													variant="secondary"
													class="shrink-0 rounded-full border border-border/10 bg-secondary/50 px-2 py-0.5 text-[11px]"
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
		</section>
	</div>
</main>
