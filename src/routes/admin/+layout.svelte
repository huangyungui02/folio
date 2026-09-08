<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Pathname } from '$app/types';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import KeyRound from '@lucide/svelte/icons/key-round';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import UserRound from '@lucide/svelte/icons/user-round';
	import type { Snippet } from 'svelte';
	import FolioMark from '$lib/components/folio-mark.svelte';
	import ThemeToggle from '$lib/components/theme-toggle.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Separator } from '$lib/components/ui/separator';
	import { m } from '$lib/paraglide/messages';
	import { localizeHref } from '$lib/paraglide/runtime';

	let { children }: { children: Snippet } = $props();

	const publicSiteHref = resolve(localizeHref('/') as Pathname);
	let activeSection = $derived(page.route.id?.split('/')[2] ?? null);
	let codesActive = $derived(page.route.id === '/admin/codes');
</script>

<main class="flex h-dvh w-screen overflow-hidden overscroll-none bg-background text-foreground">
	<aside
		class="hidden h-full w-64 shrink-0 justify-between border-r border-border/30 bg-sidebar/50 px-6 py-10 backdrop-blur-xs lg:flex lg:flex-col"
	>
		<div class="flex min-h-0 flex-1 flex-col">
			<div class="flex shrink-0 items-center gap-3 text-foreground">
				<span class="flex size-9 items-center justify-center"><FolioMark /></span>
				<span class="font-serif text-base font-normal tracking-[0.12em]">{m.admin_brand()}</span>
			</div>
			<nav
				class="mt-10 flex flex-col gap-1.5 overflow-y-auto overscroll-y-contain pr-1"
				aria-label={m.admin_content_sections()}
			>
				<a
					class={[
						'flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-200',
						activeSection === 'themes'
							? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground shadow-2xs'
							: 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground'
					]}
					href={resolve('/admin/themes')}
				>
					<LayoutGrid class="size-4" />
					<span>{m.admin_themes()}</span>
				</a>
				<a
					class={[
						'flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-200',
						activeSection === 'soulers'
							? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground shadow-2xs'
							: 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground'
					]}
					href={resolve('/admin/soulers')}
				>
					<UserRound class="size-4" />
					<span>{m.admin_soulers()}</span>
				</a>
				<a
					class={[
						'flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-200',
						activeSection === 'folios'
							? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground shadow-2xs'
							: 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground'
					]}
					href={resolve('/admin/folios')}
				>
					<BookOpen class="size-4" />
					<span>{m.admin_folios()}</span>
				</a>
			</nav>
		</div>
		<div class="mt-auto flex shrink-0 flex-col gap-4 pt-6">
			<Separator class="bg-border/30" />
			<Button
				variant={codesActive ? 'secondary' : 'ghost'}
				size="sm"
				href={resolve('/admin/codes')}
				class="justify-start"
				aria-current={codesActive ? 'page' : undefined}
			>
				<KeyRound data-icon="inline-start" />
				<span>{m.admin_generate_code()}</span>
			</Button>
			<div class="flex items-center gap-2">
				<Button
					variant="outline"
					size="sm"
					href={publicSiteHref}
					class="h-9 flex-1 gap-2 rounded-xl border border-border/30 bg-secondary/15 text-xs text-muted-foreground transition-all duration-300 hover:bg-secondary/30 hover:text-foreground"
				>
					<ArrowLeft />
					<span>{m.admin_view_site()}</span>
				</Button>
				<ThemeToggle
					class="size-9 shrink-0 rounded-xl border border-border/30 bg-secondary/15 transition-all duration-300 hover:bg-secondary/30 [&_svg]:size-4"
					toLightLabel={m.theme_to_light()}
					toDarkLabel={m.theme_to_dark()}
				/>
			</div>
		</div>
	</aside>

	{@render children()}
</main>
