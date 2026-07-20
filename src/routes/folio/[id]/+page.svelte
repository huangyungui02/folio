<script lang="ts">
	import { goto } from '$app/navigation';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import type { SubmitFunction } from '@sveltejs/kit';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ChevronUp from '@lucide/svelte/icons/chevron-up';
	import AuthDialog from '$lib/components/auth-dialog.svelte';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let expandedSoulerIds = $state<string[]>([]);
	let authOpen = $state(false);
	let authIntent = $state<'bookmark' | 'experience'>('experience');
	let bookmarkPending = $state(false);
	const localizedHref = (path: string) => resolve(localizeHref(path) as Pathname);
	const experienceHref = $derived(localizedHref(`/folio/${data.folio.id}/experience`));

	function toggleSoulerIntroduction(id: string) {
		expandedSoulerIds = expandedSoulerIds.includes(id)
			? expandedSoulerIds.filter((soulerId) => soulerId !== id)
			: [...expandedSoulerIds, id];
	}

	function enterExperience() {
		void goto(experienceHref);
	}

	const enhanceBookmark: SubmitFunction = () => {
		bookmarkPending = true;

		return async ({ update }) => {
			try {
				await update({ reset: false });
			} finally {
				bookmarkPending = false;
			}
		};
	};

	function handleAuthSuccess() {
		if (authIntent === 'experience') enterExperience();
	}
</script>

<svelte:head
	><title>{data.folio.title} · Folio</title><meta
		name="description"
		content={data.folio.description || data.folio.subtitle}
	/></svelte:head
>

<main class="min-h-screen bg-background pb-32 text-foreground">
	<header class="fixed inset-x-0 top-0 z-20">
		<div
			class="mx-auto flex h-20 w-full max-w-[800px] items-center justify-between gap-4 px-6 sm:px-8"
		>
			<Button
				variant="glass"
				size="icon"
				href={localizedHref('/')}
				class="rounded-full"
				aria-label={m.folio_back()}><ArrowLeft /></Button
			>
			{#if data.user}
				<form method="POST" action="?/setBookmark" use:enhance={enhanceBookmark}>
					<input type="hidden" name="folioId" value={data.folio.id} />
					<input type="hidden" name="bookmarked" value={String(!data.folio.isBookmarked)} />
					<Button
						type="submit"
						variant="glass"
						size="icon"
						class="rounded-full"
						disabled={bookmarkPending}
						aria-label={m.folio_bookmark()}
						aria-pressed={data.folio.isBookmarked}
					>
						<Bookmark fill={data.folio.isBookmarked ? 'currentColor' : 'none'} />
					</Button>
				</form>
			{:else}
				<Button
					type="button"
					variant="glass"
					size="icon"
					class="rounded-full"
					onclick={() => {
						authIntent = 'bookmark';
						authOpen = true;
					}}
					aria-label={m.folio_bookmark()}
					aria-pressed="false"
				>
					<Bookmark />
				</Button>
			{/if}
		</div>
	</header>

	<div class="relative h-[280px] w-full overflow-hidden sm:h-[360px] md:h-[420px] lg:h-[480px]">
		{#if data.folio.coverUrl}<img
				src={data.folio.coverUrl}
				alt={data.folio.title}
				class="size-full object-cover object-center brightness-[0.92] transition-all duration-1000"
			/>{:else}<div
				class="flex size-full items-center justify-center bg-gradient-to-b from-accent/30 via-accent/15 to-background"
			>
				<span class="font-serif text-3xl italic tracking-widest text-muted-foreground/30"
					>{data.folio.title}</span
				>
			</div>{/if}
		<div
			class="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-background to-transparent"
		></div>
	</div>

	<div class="relative z-10 mx-auto -mt-16 max-w-[800px] px-6 sm:px-8">
		<h1
			class="animate-in fade-in slide-in-from-bottom-6 font-serif text-4xl font-bold leading-[1.15] tracking-tight duration-700 sm:text-5xl md:text-6xl"
		>
			{data.folio.title}
		</h1>
		<div
			class="animate-in fade-in slide-in-from-bottom-6 mt-8 flex flex-wrap items-center gap-2.5 border-y border-border/30 py-6 font-serif text-sm text-muted-foreground/90 duration-700 [animation-delay:100ms]"
		>
			<span>{m.folio_themes()}:</span>{#each data.folio.themes as theme (theme.id)}<Badge
					variant="secondary">{theme.name}</Badge
				>{/each}
		</div>

		{#if data.folio.subtitle}<blockquote
				class="animate-in fade-in slide-in-from-bottom-6 my-12 rounded-2xl border border-border/20 bg-secondary/35 p-6 duration-700 [animation-delay:200ms] sm:p-8"
			>
				<p class="font-serif text-lg italic leading-relaxed text-foreground/90 sm:text-xl">
					{data.folio.subtitle}
				</p>
			</blockquote>{/if}

		{#if data.folio.description}<section
				class="animate-in fade-in slide-in-from-bottom-6 mt-12 duration-700 [animation-delay:300ms]"
			>
				<h2 class="border-l-2 border-primary/50 pl-3 font-serif text-xl font-bold">
					{m.folio_about()}
				</h2>
				<p
					class="mt-6 whitespace-pre-line text-justify font-serif text-base font-light leading-relaxed text-foreground/85 md:text-lg md:leading-loose"
				>
					{data.folio.description}
				</p>
			</section>{/if}

		{#if data.folio.soulers.length > 0}<section
				class="animate-in fade-in slide-in-from-bottom-6 mt-12 border-t border-border/20 pt-8 duration-700 [animation-delay:400ms]"
			>
				<h2 class="border-l-2 border-primary/50 pl-3 font-serif text-xl font-bold">
					{m.folio_related()}
				</h2>
				<div class="mt-8 flex flex-col gap-5">
					{#each data.folio.soulers as souler (souler.id)}
						{@const isExpanded = expandedSoulerIds.includes(souler.id)}
						<article
							class="group flex w-full gap-5 rounded-2xl border border-border/30 bg-card/15 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-border/60 hover:shadow-md sm:p-5"
						>
							<div
								class="relative h-36 w-28 shrink-0 overflow-hidden rounded-xl border border-border/20 bg-muted/30 sm:h-40 sm:w-32"
							>
								{#if souler.avatarUrl}<img
										src={souler.avatarUrl}
										alt={souler.name}
										class="size-full object-cover grayscale transition-all duration-700 group-hover:scale-105 group-hover:grayscale-0"
									/>{:else}<div
										class="flex size-full items-center justify-center font-serif text-2xl text-muted-foreground/40"
									>
										{souler.initials}
									</div>{/if}
							</div>
							<div class="min-w-0 flex-1 py-2">
								<h3 class="truncate font-serif text-lg font-semibold tracking-wide">
									{souler.name}
								</h3>
								{#if souler.introduction}<p
										id={`souler-introduction-${souler.id}`}
										class={[
											'mt-3 whitespace-pre-line text-sm leading-7 text-muted-foreground',
											!isExpanded && 'line-clamp-3'
										]}
									>
										{souler.introduction}
									</p>
									<Button
										variant="link"
										size="sm"
										class="mt-2 h-auto px-0"
										onclick={() => toggleSoulerIntroduction(souler.id)}
										aria-expanded={isExpanded}
										aria-controls={`souler-introduction-${souler.id}`}
									>
										{isExpanded ? m.folio_collapse() : m.folio_expand()}
										{#if isExpanded}<ChevronUp data-icon="inline-end" />{:else}<ChevronDown
												data-icon="inline-end"
											/>{/if}
									</Button>
								{/if}
							</div>
						</article>
					{/each}
				</div>
			</section>{/if}
	</div>

	<div
		class="animate-in fade-in fixed inset-x-0 bottom-6 z-20 flex justify-center px-4 duration-1000"
	>
		<Button
			href={data.user ? experienceHref : undefined}
			size="lg"
			class="group h-12 w-full max-w-xs rounded-full font-serif text-sm tracking-widest shadow-lg transition-all hover:scale-[1.02]"
			onclick={() => {
				if (!data.user) {
					authIntent = 'experience';
					authOpen = true;
				}
			}}
			>{m.folio_start()}<ArrowRight
				data-icon="inline-end"
				class="transition-transform group-hover:translate-x-1"
			/></Button
		>
	</div>
</main>

<AuthDialog bind:open={authOpen} onsuccess={handleAuthSuccess} />
