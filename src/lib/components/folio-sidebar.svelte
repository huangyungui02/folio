<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import Compass from '@lucide/svelte/icons/compass';
	import History from '@lucide/svelte/icons/history';
	import FilePenLine from '@lucide/svelte/icons/file-pen-line';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Separator } from '$lib/components/ui/separator';
	import FolioMark from '$lib/components/folio-mark.svelte';

	let {
		user,
		active,
		onunauthenticated
	}: {
		user: { email: string; name: string; image?: string | null } | null;
		active: 'explore' | 'bookmarks' | 'history' | 'submissions' | 'account';
		onunauthenticated: () => void;
	} = $props();

	const accountLabel = $derived(user?.name ?? m.account_sign_in());
	const accountInitial = $derived((Array.from(user?.name?.trim() ?? '')[0] ?? 'F').toUpperCase());
	const navItems = [
		{ id: 'explore' as const, label: m.nav_explore(), icon: Compass, href: '/' },
		{ id: 'bookmarks' as const, label: m.nav_bookmarks(), icon: Bookmark, href: '/bookmarks' },
		{ id: 'history' as const, label: m.nav_history(), icon: History, href: '/history' },
		{
			id: 'submissions' as const,
			label: m.nav_submissions(),
			icon: FilePenLine,
			href: '/submissions'
		}
	];
</script>

<aside
	class="hidden w-64 shrink-0 border-r bg-sidebar/90 px-8 py-10 lg:flex lg:h-screen lg:flex-col lg:overflow-hidden"
>
	<div class="flex flex-col">
		<a
			class="flex items-center gap-3 font-serif text-[1.75rem] font-normal tracking-[0.16em]"
			href={resolve(localizeHref('/') as Pathname)}
		>
			<span class="flex size-9 items-center justify-center text-foreground"><FolioMark /></span>
			<span>FOLIO</span>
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
			{#if (item.id === 'bookmarks' || item.id === 'history' || item.id === 'submissions') && !user}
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
		<a
			href={resolve(localizeHref('/account') as Pathname)}
			class={[
				'group flex items-center justify-between gap-3 rounded-xl p-2 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
				active === 'account' ? 'bg-sidebar-accent' : 'hover:bg-sidebar-accent/60'
			]}
		>
			<div class="flex min-w-0 items-center gap-2.5 pl-0.5">
				<Avatar.Root
					class="size-9 border border-border/20 transition-transform duration-300 group-hover:scale-105"
				>
					{#if user?.image}<Avatar.Image src={user.image} alt={user.name} />{/if}
					<Avatar.Fallback class="bg-background text-xs font-semibold text-muted-foreground">
						{accountInitial}
					</Avatar.Fallback>
				</Avatar.Root>
				<span class="truncate text-xs font-semibold text-foreground/90">{accountLabel}</span>
			</div>
			<ArrowRight
				class="size-4 shrink-0 text-muted-foreground/50 transition-colors duration-300 group-hover:text-foreground"
				strokeWidth={1.7}
			/>
		</a>
	</div>
</aside>
