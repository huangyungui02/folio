<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import Compass from '@lucide/svelte/icons/compass';
	import History from '@lucide/svelte/icons/history';
	import UserRound from '@lucide/svelte/icons/user-round';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';

	type NavItemId = 'explore' | 'bookmarks' | 'history' | 'account';

	let {
		active,
		user,
		onunauthenticated
	}: {
		active: NavItemId;
		user: { email: string } | null;
		onunauthenticated: () => void;
	} = $props();

	const navItems = [
		{ id: 'explore' as const, label: m.nav_explore(), icon: Compass, href: '/' },
		{ id: 'bookmarks' as const, label: m.nav_bookmarks(), icon: Bookmark, href: '/bookmarks' },
		{ id: 'history' as const, label: m.nav_history(), icon: History, href: '/history' },
		{ id: 'account' as const, label: m.nav_my(), icon: UserRound, href: '/account' }
	];

	const itemClasses = (isActive: boolean) => [
		'flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
		isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
	];
</script>

<nav
	class="fixed inset-x-3 z-40 mx-auto max-w-md rounded-2xl border border-border/60 bg-background/90 p-1.5 shadow-[0_8px_32px_-12px_color-mix(in_oklab,var(--foreground)_24%,transparent)] backdrop-blur-xl lg:hidden"
	style:bottom="max(0.75rem, env(safe-area-inset-bottom))"
	aria-label="Folio"
>
	<div class="flex h-14 items-stretch">
		{#each navItems as item (item.id)}
			{@const Icon = item.icon}
			{@const isActive = active === item.id}
			{#if (item.id === 'bookmarks' || item.id === 'history') && !user}
				<button
					type="button"
					class={itemClasses(isActive)}
					aria-current={isActive ? 'page' : undefined}
					onclick={onunauthenticated}
				>
					<Icon class="size-5" strokeWidth={isActive ? 2 : 1.7} />
					<span class="truncate">{item.label}</span>
				</button>
			{:else}
				<a
					class={itemClasses(isActive)}
					aria-current={isActive ? 'page' : undefined}
					href={resolve(localizeHref(item.href) as Pathname)}
				>
					<Icon class="size-5" strokeWidth={isActive ? 2 : 1.7} />
					<span class="truncate">{item.label}</span>
				</a>
			{/if}
		{/each}
	</div>
</nav>
