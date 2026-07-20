<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Pathname } from '$app/types';
	import type { SubmitFunction } from '@sveltejs/kit';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Compass from '@lucide/svelte/icons/compass';
	import History from '@lucide/svelte/icons/history';
	import LogOut from '@lucide/svelte/icons/log-out';
	import Menu from '@lucide/svelte/icons/menu';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Separator } from '$lib/components/ui/separator';
	import AuthDialog from '$lib/components/auth-dialog.svelte';
	import FolioMark from '$lib/components/folio-mark.svelte';
	import LanguageToggle from '$lib/components/language-toggle.svelte';
	import ThemeToggle from '$lib/components/theme-toggle.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let authOpen = $state(page.url.searchParams.get('auth') === 'sign-in');
	let pendingBookmarkIds = $state<string[]>([]);

	const accountLabel = $derived(data.user?.email ?? m.account_sign_in());
	const accountInitial = $derived((data.user?.email?.[0] ?? 'F').toUpperCase());
	const navItems = [
		{ label: m.nav_explore(), icon: Compass, active: true },
		{ label: m.nav_bookmarks(), icon: Bookmark },
		{ label: m.nav_history(), icon: History }
	];

	function enhanceBookmark(folioId: string): SubmitFunction {
		return () => {
			pendingBookmarkIds = [...pendingBookmarkIds, folioId];

			return async ({ update }) => {
				try {
					await update({ reset: false });
				} finally {
					pendingBookmarkIds = pendingBookmarkIds.filter((id) => id !== folioId);
				}
			};
		};
	}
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
			<div class="flex flex-col">
				<a
					class="flex items-center gap-2.5 font-serif text-4xl font-semibold tracking-normal"
					href={resolve(localizeHref('/') as Pathname)}
				>
					<span class="size-9 text-foreground flex items-center justify-center">
						<FolioMark />
					</span>
					<span>Folio</span>
				</a>
				<p class="mt-2.5 text-[13px] tracking-widest text-muted-foreground/80 pl-0.5">
					{m.site_tagline()}
				</p>
			</div>

			<nav class="mt-10 flex flex-col gap-2" aria-label="Folio">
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

			<Separator class="mt-auto bg-border/25" />
			<div class="mt-4 flex flex-col gap-2">
				<div class="flex items-center justify-between px-2">
					<ThemeToggle variant="ghost" />
					<LanguageToggle />
				</div>

				{#if data.user}
					<div
						class="flex items-center justify-between gap-3 rounded-xl p-2 hover:bg-sidebar-accent/60 transition-all duration-300"
					>
						<div class="flex min-w-0 items-center gap-2.5 pl-0.5">
							<Avatar.Root class="size-9 border border-border/20">
								<Avatar.Fallback class="bg-background text-xs font-semibold text-muted-foreground"
									>{accountInitial}</Avatar.Fallback
								>
							</Avatar.Root>
							<span class="truncate text-xs font-semibold text-foreground/90">{accountLabel}</span>
						</div>
						<form method="POST" action="?/signOut" use:enhance class="shrink-0">
							<Button
								type="submit"
								variant="ghost"
								size="icon"
								class="size-9 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all duration-250"
								aria-label={m.account_sign_out()}
							>
								<LogOut class="size-[17px]" strokeWidth={1.8} />
							</Button>
						</form>
					</div>
				{:else}
					<button
						type="button"
						onclick={() => (authOpen = true)}
						class="group flex items-center justify-between gap-3 rounded-xl p-2 hover:bg-sidebar-accent/60 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
					>
						<div class="flex min-w-0 items-center gap-2.5 pl-0.5">
							<Avatar.Root
								class="size-9 border border-border/20 transition-transform duration-300 group-hover:scale-105"
							>
								<Avatar.Fallback class="bg-background text-xs font-semibold text-muted-foreground"
									>{accountInitial}</Avatar.Fallback
								>
							</Avatar.Root>
							<span class="truncate text-xs font-semibold text-foreground/90">{accountLabel}</span>
						</div>
						<div class="size-9 flex items-center justify-center shrink-0">
							<ArrowRight
								class="size-4 text-muted-foreground/60 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-foreground"
								strokeWidth={1.8}
							/>
						</div>
					</button>
				{/if}
			</div>
		</aside>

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
				<div
					class="grid grid-cols-1 justify-center gap-6 sm:grid-cols-[repeat(auto-fit,minmax(280px,320px))]"
				>
					{#each data.content.folios as folio (folio.id)}
						<Card.Root
							class="group relative overflow-hidden rounded-xl border border-border/40 bg-card/60 py-0 backdrop-blur-xs transition-all duration-300 hover:-translate-y-1 hover:border-border/70 hover:shadow-md"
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
							{#if data.user}
								<form
									method="POST"
									action="?/setBookmark"
									use:enhance={enhanceBookmark(folio.id)}
									class="absolute right-3 top-3"
								>
									<input type="hidden" name="folioId" value={folio.id} />
									<input type="hidden" name="bookmarked" value={String(!folio.isBookmarked)} />
									<Button
										type="submit"
										variant="ghost"
										size="icon"
										class="rounded-full bg-background/75 text-foreground shadow-xs backdrop-blur hover:bg-background/90"
										disabled={pendingBookmarkIds.includes(folio.id)}
										aria-label={m.folio_bookmark()}
										aria-pressed={folio.isBookmarked}
									>
										<Bookmark fill={folio.isBookmarked ? 'currentColor' : 'none'} />
									</Button>
								</form>
							{:else}
								<Button
									type="button"
									variant="ghost"
									size="icon"
									class="absolute right-3 top-3 rounded-full bg-background/75 text-foreground shadow-xs backdrop-blur hover:bg-background/90"
									onclick={() => (authOpen = true)}
									aria-label={m.folio_bookmark()}
									aria-pressed="false"
								>
									<Bookmark />
								</Button>
							{/if}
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

{#if !data.user}
	<AuthDialog bind:open={authOpen} />
{/if}
