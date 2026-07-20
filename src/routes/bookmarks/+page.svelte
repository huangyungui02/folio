<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import Menu from '@lucide/svelte/icons/menu';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Button } from '$lib/components/ui/button';
	import FolioCardGrid from '$lib/components/folio-card-grid.svelte';
	import FolioMark from '$lib/components/folio-mark.svelte';
	import FolioSidebar from '$lib/components/folio-sidebar.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const accountInitial = $derived((data.user?.email?.[0] ?? 'F').toUpperCase());
</script>

<svelte:head>
	<title>{m.nav_bookmarks()} · Folio</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<main class="min-h-screen bg-background text-foreground lg:h-screen lg:overflow-hidden">
	<div class="mx-auto flex min-h-screen w-full max-w-[1720px] lg:h-screen">
		<FolioSidebar user={data.user} active="bookmarks" onunauthenticated={() => {}} />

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
					<span class="size-8 p-0.5 text-foreground"><FolioMark /></span>
					<span>Folio</span>
				</a>
				<div class="flex items-center gap-2">
					<Avatar.Root class="size-8">
						<Avatar.Fallback>{accountInitial}</Avatar.Fallback>
					</Avatar.Root>
					<Button variant="glass" size="icon-sm" class="rounded-full" aria-label={m.nav_menu()}>
						<Menu />
					</Button>
				</div>
			</header>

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
