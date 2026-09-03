<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { localizeHref } from '$lib/paraglide/runtime';
	import { Badge } from '$lib/components/ui/badge';
	import * as Avatar from '$lib/components/ui/avatar';
	import * as Card from '$lib/components/ui/card';
	import BookmarkButton from '$lib/components/bookmark-button.svelte';

	let {
		folios,
		authenticated,
		emptyLabel,
		invalidateBookmarksOnSuccess = false,
		columns = 'default',
		onunauthenticated
	}: {
		folios: Array<{
			id: string;
			title: string;
			subtitle: string;
			coverUrl: string | null;
			author: { name: string; initials: string; avatarUrl: string | null } | null;
			tags: Array<{ id: string; name: string }>;
			isBookmarked: boolean;
		}>;
		authenticated: boolean;
		emptyLabel: string;
		invalidateBookmarksOnSuccess?: boolean;
		columns?: 'default' | 'bookmarks';
		onunauthenticated: () => void;
	} = $props();
</script>

<div
	class={[
		'grid gap-3 sm:gap-5',
		columns === 'bookmarks'
			? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
			: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
	]}
>
	{#each folios as folio (folio.id)}
		<Card.Root
			class="group relative overflow-hidden rounded-xl border border-border/40 bg-card/60 py-0 backdrop-blur-xs transition-all duration-300 hover:-translate-y-1 hover:border-border/70 hover:shadow-md"
		>
			<a
				class="block focus-visible:outline-none"
				href={resolve(localizeHref(`/folio/${folio.id}`) as Pathname)}
			>
				<div class="relative aspect-[4/3] w-full overflow-hidden bg-muted">
					<div class="absolute inset-0 transition-transform duration-700 group-hover:scale-105">
						{#if folio.coverUrl}
							<img
								src={folio.coverUrl}
								alt={folio.title}
								class={['size-full object-cover', columns === 'default' && 'brightness-[0.92]']}
							/>
						{:else}
							<div
								class="flex size-full items-center justify-center bg-secondary/40 px-6 text-center"
							>
								<span class="font-serif text-2xl text-muted-foreground">{folio.title}</span>
							</div>
						{/if}
						{#if columns === 'default'}
							<div
								class="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-card via-card/65 to-transparent"
							></div>
						{/if}
					</div>
					{#if columns === 'default' && folio.author}
						<div
							class="absolute left-3 top-3 flex max-w-[calc(100%-4.75rem)] items-center gap-1.5 rounded-full bg-background/55 py-1 pl-1 pr-2.5 text-[11px] text-foreground/70 shadow-xs backdrop-blur-md"
						>
							<Avatar.Root class="size-5 border border-border/20">
								{#if folio.author.avatarUrl}
									<Avatar.Image src={folio.author.avatarUrl} alt={folio.author.name} />
								{/if}
								<Avatar.Fallback class="bg-secondary/80 font-serif text-[9px]">
									{folio.author.initials}
								</Avatar.Fallback>
							</Avatar.Root>
							<span class="truncate font-serif tracking-wide">{folio.author.name}</span>
						</div>
					{/if}
				</div>
				<Card.Content
					class={['pb-5', columns === 'default' ? 'relative z-10 -mt-16 pt-2' : 'pt-4']}
				>
					<h3
						class={[
							'truncate font-serif font-semibold',
							columns === 'bookmarks' ? 'text-base leading-6 sm:text-lg' : 'text-xl leading-7'
						]}
					>
						{folio.title}
					</h3>
					{#if folio.subtitle}
						<p class="mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground">
							{folio.subtitle}
						</p>
					{/if}
					{#if columns === 'default' && folio.tags.length}
						<div class="mt-4 flex flex-nowrap gap-2 overflow-hidden">
							{#each folio.tags.slice(0, 3) as tag (tag.id)}
								<Badge
									variant="secondary"
									class="shrink-0 rounded-full border border-border/10 bg-secondary/50 px-2 py-0.5 text-[11px]"
								>
									{tag.name}
								</Badge>
							{/each}
						</div>
					{/if}
				</Card.Content>
			</a>
			<div class="absolute right-3 top-3">
				<BookmarkButton
					folioId={folio.id}
					initialBookmarked={folio.isBookmarked}
					{authenticated}
					invalidateOnSuccess={invalidateBookmarksOnSuccess}
					{onunauthenticated}
					class="rounded-full bg-background/75 text-foreground shadow-xs backdrop-blur hover:bg-background/90"
				/>
			</div>
		</Card.Root>
	{:else}
		<p
			class="col-span-full rounded-xl border border-dashed bg-card/40 p-8 text-center text-sm text-muted-foreground"
		>
			{emptyLabel}
		</p>
	{/each}
</div>
