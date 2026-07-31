<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import Compass from '@lucide/svelte/icons/compass';
	import History from '@lucide/svelte/icons/history';
	import LogOut from '@lucide/svelte/icons/log-out';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Button } from '$lib/components/ui/button';
	import { Separator } from '$lib/components/ui/separator';
	import FolioMark from '$lib/components/folio-mark.svelte';
	import LanguageToggle from '$lib/components/language-toggle.svelte';
	import ThemeToggle from '$lib/components/theme-toggle.svelte';

	let {
		user,
		active,
		onunauthenticated
	}: {
		user: { email: string } | null;
		active: 'explore' | 'bookmarks' | 'history' | 'account';
		onunauthenticated: () => void;
	} = $props();

	const accountLabel = $derived(user?.email ?? m.account_sign_in());
	const accountInitial = $derived((user?.email?.[0] ?? 'F').toUpperCase());
	const navItems = [
		{ id: 'explore' as const, label: m.nav_explore(), icon: Compass, href: '/' },
		{ id: 'bookmarks' as const, label: m.nav_bookmarks(), icon: Bookmark, href: '/bookmarks' },
		{ id: 'history' as const, label: m.nav_history(), icon: History, href: '/history' }
	];
</script>

<aside
	class="hidden w-64 shrink-0 border-r bg-sidebar/90 px-8 py-10 lg:flex lg:h-screen lg:flex-col lg:overflow-hidden"
>
	<div class="flex flex-col">
		<a
			class="flex items-center gap-2.5 font-serif text-4xl font-semibold tracking-normal"
			href={resolve(localizeHref('/') as Pathname)}
		>
			<span class="flex size-9 items-center justify-center text-foreground"><FolioMark /></span>
			<span>Folio</span>
		</a>
		<p class="mt-2.5 pl-0.5 text-[13px] tracking-widest text-muted-foreground/80">
			{m.site_tagline()}
		</p>
	</div>

	<nav class="mt-10 flex flex-col gap-2" aria-label="Folio">
		{#each navItems as item (item.id)}
			{@const Icon = item.icon}
			{@const classes = [
				'flex h-12 items-center gap-4 rounded-xl px-4 text-[15px] transition-colors',
				item.id === active
					? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm'
					: 'text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground'
			]}
			{#if (item.id === 'bookmarks' || item.id === 'history') && !user}
				<button type="button" class={classes} onclick={onunauthenticated}>
					<Icon strokeWidth={1.7} />
					<span>{item.label}</span>
				</button>
			{:else}
				<a class={classes} href={resolve(localizeHref(item.href) as Pathname)}>
					<Icon strokeWidth={1.7} />
					<span>{item.label}</span>
				</a>
			{/if}
		{/each}
	</nav>

	<Separator class="mt-auto bg-border/25" />
	<div class="mt-4 flex flex-col gap-2">
		<div class="flex items-center justify-between px-2">
			<ThemeToggle variant="ghost" />
			<LanguageToggle />
		</div>

		{#if user}
			<div
				class="flex items-center justify-between gap-3 rounded-xl p-2 transition-all duration-300 hover:bg-sidebar-accent/60"
			>
				<div class="flex min-w-0 items-center gap-2.5 pl-0.5">
					<Avatar.Root class="size-9 border border-border/20">
						<Avatar.Fallback class="bg-background text-xs font-semibold text-muted-foreground">
							{accountInitial}
						</Avatar.Fallback>
					</Avatar.Root>
					<span class="truncate text-xs font-semibold text-foreground/90">{accountLabel}</span>
				</div>
				<form method="POST" action="?/signOut" use:enhance class="shrink-0">
					<Button
						type="submit"
						variant="ghost"
						size="icon"
						class="size-9 rounded-xl transition-all duration-250 hover:bg-destructive/10 hover:text-destructive"
						aria-label={m.account_sign_out()}
					>
						<LogOut strokeWidth={1.8} />
					</Button>
				</form>
			</div>
		{:else}
			<button
				type="button"
				onclick={onunauthenticated}
				class="group flex items-center justify-between gap-3 rounded-xl p-2 transition-all duration-300 hover:bg-sidebar-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
			>
				<div class="flex min-w-0 items-center gap-2.5 pl-0.5">
					<Avatar.Root
						class="size-9 border border-border/20 transition-transform duration-300 group-hover:scale-105"
					>
						<Avatar.Fallback class="bg-background text-xs font-semibold text-muted-foreground">
							{accountInitial}
						</Avatar.Fallback>
					</Avatar.Root>
					<span class="truncate text-xs font-semibold text-foreground/90">{accountLabel}</span>
				</div>
				<div class="flex size-9 shrink-0 items-center justify-center">
					<ArrowRight
						class="text-muted-foreground/60 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-foreground"
						strokeWidth={1.8}
					/>
				</div>
			</button>
		{/if}
	</div>
</aside>
