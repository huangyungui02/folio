<script lang="ts">
	import type { Snippet } from 'svelte';
	import { navigating, page } from '$app/state';
	import AppPageSkeleton from '$lib/components/app-page-skeleton.svelte';
	import AuthDialog from '$lib/components/auth-dialog.svelte';
	import FolioSidebar from '$lib/components/folio-sidebar.svelte';
	import MobileBottomNav from '$lib/components/mobile-bottom-nav.svelte';
	import type { LayoutData } from './$types';
	import { setAppShellContext } from './app-shell-context.svelte';

	type NavItemId = 'explore' | 'bookmarks' | 'history' | 'submissions' | 'account';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();
	let authOpen = $state(page.url.searchParams.get('auth') === 'sign-in');

	function activeNavItem(routeId: string | null): NavItemId {
		if (routeId === '/(app)/bookmarks') return 'bookmarks';
		if (routeId === '/(app)/history') return 'history';
		if (routeId?.startsWith('/(app)/submissions')) return 'submissions';
		if (routeId === '/(app)/account') return 'account';
		return 'explore';
	}

	function pendingAppPage(
		routeId: string | null | undefined
	): Exclude<NavItemId, 'submissions'> | null {
		if (routeId === '/(app)') return 'explore';
		if (routeId === '/(app)/bookmarks') return 'bookmarks';
		if (routeId === '/(app)/history') return 'history';
		if (routeId === '/(app)/account') return 'account';
		return null;
	}

	const pendingPage = $derived(pendingAppPage(navigating.to?.route.id));
	const active = $derived(pendingPage ?? activeNavItem(page.route.id));
	const openAuth = () => (authOpen = true);

	setAppShellContext({ openAuth });
</script>

<main class="min-h-screen bg-background text-foreground lg:h-screen lg:overflow-hidden">
	<div class="mx-auto flex min-h-screen w-full max-w-[1720px] lg:h-screen">
		<FolioSidebar user={data.user} {active} onunauthenticated={openAuth} />
		{#if pendingPage}
			<AppPageSkeleton page={pendingPage} />
		{:else}
			{@render children()}
		{/if}
	</div>
</main>

<MobileBottomNav user={data.user} {active} onunauthenticated={openAuth} />

{#if !data.user}
	<AuthDialog bind:open={authOpen} />
{/if}
