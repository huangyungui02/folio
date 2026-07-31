<script lang="ts">
	import { m } from '$lib/paraglide/messages.js';
	import FolioCardGrid from '$lib/components/folio-card-grid.svelte';
	import FolioSidebar from '$lib/components/folio-sidebar.svelte';
	import MobileBottomNav from '$lib/components/mobile-bottom-nav.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>{m.nav_bookmarks()} · Folio</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<main class="min-h-screen bg-background text-foreground lg:h-screen lg:overflow-hidden">
	<div class="mx-auto flex min-h-screen w-full max-w-[1720px] lg:h-screen">
		<FolioSidebar user={data.user} active="bookmarks" onunauthenticated={() => {}} />

		<section
			class="min-w-0 flex-1 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-10 sm:px-6 sm:pt-14 lg:h-screen lg:overflow-y-auto lg:px-10 lg:py-12"
		>
			<div class="mx-auto w-full max-w-6xl">
				<header class="mb-7 px-1 sm:mb-9">
					<p class="text-xs uppercase tracking-[0.24em] text-muted-foreground/70">Folio</p>
					<h1 class="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
						{m.nav_bookmarks()}
					</h1>
				</header>

				<FolioCardGrid
					folios={data.folios}
					authenticated={true}
					emptyLabel={m.bookmarks_empty()}
					invalidateBookmarksOnSuccess={true}
					columns="bookmarks"
					onunauthenticated={() => {}}
				/>
			</div>
		</section>
	</div>
</main>

<MobileBottomNav user={data.user} active="bookmarks" onunauthenticated={() => {}} />
