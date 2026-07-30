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
			class="min-w-0 flex-1 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 lg:h-screen lg:overflow-y-auto lg:px-8 lg:py-6"
		>
			<div class="mx-auto max-w-6xl">
				<FolioCardGrid
					folios={data.folios}
					authenticated={true}
					emptyLabel={m.bookmarks_empty()}
					invalidateBookmarksOnSuccess={true}
					onunauthenticated={() => {}}
				/>
			</div>
		</section>
	</div>
</main>

<MobileBottomNav user={data.user} active="bookmarks" onunauthenticated={() => {}} />
