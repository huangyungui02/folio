<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import Compass from '@lucide/svelte/icons/compass';
	import History from '@lucide/svelte/icons/history';
	import FilePenLine from '@lucide/svelte/icons/file-pen-line';
	import UserRound from '@lucide/svelte/icons/user-round';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';

	type NavItemId = 'explore' | 'bookmarks' | 'history' | 'submissions' | 'account';

	let {
		active,
		user,
		onunauthenticated
	}: {
		active: NavItemId;
		user: { email: string; name: string; image?: string | null } | null;
		onunauthenticated: () => void;
	} = $props();

	const navItems = [
		{ id: 'explore' as const, label: m.nav_explore(), icon: Compass, href: '/' },
		{ id: 'bookmarks' as const, label: m.nav_bookmarks(), icon: Bookmark, href: '/bookmarks' },
		{ id: 'history' as const, label: m.nav_history(), icon: History, href: '/history' },
		{
			id: 'submissions' as const,
			label: m.nav_submissions(),
			icon: FilePenLine,
			href: '/submissions'
		},
		{ id: 'account' as const, label: m.nav_my(), icon: UserRound, href: '/account' }
	];

	const itemClasses = (isActive: boolean) => [
		'relative z-10 flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[10px] font-medium transition-[color,background-color,box-shadow,transform] duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70 active:scale-[0.96]',
		isActive
			? 'bg-white/68 text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.82),0_1px_6px_rgba(43,35,24,0.09)] dark:bg-white/13 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_1px_6px_rgba(0,0,0,0.18)]'
			: 'text-muted-foreground hover:text-foreground'
	];
</script>

<nav
	class="fixed inset-x-5 z-40 isolate mx-auto max-w-sm overflow-hidden rounded-full border border-white/60 bg-white/48 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.72),0_8px_28px_-10px_rgba(46,38,27,0.24)] backdrop-blur-[24px] backdrop-saturate-[170%] dark:border-white/14 dark:bg-[oklch(0.18_0.01_220/0.58)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.13),0_10px_30px_-10px_rgba(0,0,0,0.5)] lg:hidden"
	style:bottom="max(0.75rem, env(safe-area-inset-bottom))"
	aria-label="Folio"
>
	<div
		class="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/35 to-white/5 dark:from-white/6 dark:to-transparent"
		aria-hidden="true"
	></div>
	<div class="relative flex h-12 items-stretch gap-0.5">
		{#each navItems as item (item.id)}
			{@const Icon = item.icon}
			{@const isActive = active === item.id}
			{#if (item.id === 'bookmarks' || item.id === 'history' || item.id === 'submissions') && !user}
				<button
					type="button"
					class={itemClasses(isActive)}
					aria-current={isActive ? 'page' : undefined}
					onclick={onunauthenticated}
				>
					<Icon class="size-5" strokeWidth={isActive ? 2.1 : 1.7} />
					<span class="truncate">{item.label}</span>
				</button>
			{:else}
				<a
					class={itemClasses(isActive)}
					aria-current={isActive ? 'page' : undefined}
					href={resolve(localizeHref(item.href) as Pathname)}
				>
					<Icon class="size-5" strokeWidth={isActive ? 2.1 : 1.7} />
					<span class="truncate">{item.label}</span>
				</a>
			{/if}
		{/each}
	</div>
</nav>
