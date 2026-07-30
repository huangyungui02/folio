<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { localizeHref } from '$lib/paraglide/runtime';
	import { Badge } from '$lib/components/ui/badge';
	import * as Card from '$lib/components/ui/card';
	import BookmarkButton from '$lib/components/bookmark-button.svelte';

	let {
		folios,
		authenticated,
		emptyLabel,
		invalidateBookmarksOnSuccess = false,
		onunauthenticated
	}: {
		folios: Array<{
			id: string;
			title: string;
			subtitle: string;
			coverUrl: string | null;
			tags: string[];
			isBookmarked: boolean;
		}>;
		authenticated: boolean;
		emptyLabel: string;
		invalidateBookmarksOnSuccess?: boolean;
		onunauthenticated: () => void;
	} = $props();
</script>

<div class="grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-3">
	{#each folios as folio (folio.id)}
		<Card.Root
			class="group relative overflow-hidden rounded-xl border border-border/40 bg-card/60 py-0 backdrop-blur-xs transition-all duration-300 hover:-translate-y-1 hover:border-border/70 hover:shadow-md"
		>
			<a
				class="block focus-visible:outline-none"
				href={resolve(localizeHref(`/folio/${folio.id}`) as Pathname)}
			>
				<div class="relative aspect-video w-full overflow-hidden bg-muted">
					{#if folio.coverUrl}
						<img
							src={folio.coverUrl}
							alt={folio.title}
							class="size-full object-cover transition-transform duration-500 group-hover:scale-105"
						/>
					{:else}
						<div
							class="flex size-full items-center justify-center bg-secondary/40 px-6 text-center"
						>
							<span class="font-serif text-2xl text-muted-foreground">{folio.title}</span>
						</div>
					{/if}
				</div>
				<Card.Content class="pb-5 pt-4">
					<h3 class="truncate font-serif text-xl font-semibold leading-7">{folio.title}</h3>
					{#if folio.subtitle}
						<p class="mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground">
							{folio.subtitle}
						</p>
					{/if}
					{#if folio.tags.length}
						<div class="mt-4 flex flex-nowrap gap-2 overflow-hidden">
							{#each folio.tags as tag (tag)}
								<Badge
									variant="secondary"
									class="shrink-0 rounded-full border border-border/10 bg-secondary/50 px-2 py-0.5 text-[11px]"
								>
									{tag}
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
