<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import AuthDialog from '$lib/components/auth-dialog.svelte';
	import BookmarkButton from '$lib/components/bookmark-button.svelte';
	import { IsMobile } from '$lib/hooks/is-mobile.svelte';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Drawer from '$lib/components/ui/drawer';
	import type { PageData } from './$types';

	type Souler = PageData['folio']['soulers'][number];

	let { data }: { data: PageData } = $props();
	const isMobile = new IsMobile();
	let selectedSouler = $state<Souler | null>(null);
	let soulerDetailsOpen = $state(false);
	let authOpen = $state(false);
	let authIntent = $state<'bookmark' | 'experience'>('experience');
	const localizedHref = (path: string) => resolve(localizeHref(path) as Pathname);
	const experienceHref = $derived(localizedHref(`/folio/${data.folio.id}/experience`));

	function openSoulerDetails(souler: Souler) {
		selectedSouler = souler;
		soulerDetailsOpen = true;
	}

	function enterExperience() {
		void goto(resolve(experienceHref as Pathname));
	}
	function handleAuthSuccess() {
		if (authIntent === 'experience') enterExperience();
	}
</script>

{#snippet soulerIntroduction(souler: Souler)}
	<div class="min-h-0 overflow-y-auto px-6 pb-8">
		<p
			class="whitespace-pre-line text-[15px] font-light leading-8 text-foreground/85 sm:text-base"
		>
			{souler.introduction}
		</p>
	</div>
{/snippet}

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
			<BookmarkButton
				folioId={data.folio.id}
				initialBookmarked={data.folio.isBookmarked}
				authenticated={Boolean(data.user)}
				variant="glass"
				class="rounded-full"
				onunauthenticated={() => {
					authIntent = 'bookmark';
					authOpen = true;
				}}
			/>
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
			class="animate-in fade-in slide-in-from-bottom-6 mt-6 flex flex-wrap items-center gap-2.5 font-serif text-sm text-muted-foreground/90 duration-700 [animation-delay:100ms]"
		>
			<span>{m.folio_themes()}:</span>{#each data.folio.themes as theme (theme.id)}<Badge
					variant="secondary">{theme.name}</Badge
				>{/each}
		</div>

		{#if data.folio.subtitle}<blockquote
				class="animate-in fade-in slide-in-from-bottom-6 my-10 rounded-2xl border border-border/20 bg-secondary/35 p-6 duration-700 [animation-delay:200ms] sm:p-8"
			>
				<p class="font-serif text-lg italic leading-relaxed text-foreground/90 sm:text-xl">
					{data.folio.subtitle}
				</p>
			</blockquote>{/if}

		{#if data.folio.description}<section
				class="animate-in fade-in slide-in-from-bottom-6 mt-10 duration-700 [animation-delay:300ms]"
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
				class="animate-in fade-in slide-in-from-bottom-6 mt-10 duration-700 [animation-delay:400ms]"
			>
				<h2 class="border-l-2 border-primary/50 pl-3 font-serif text-xl font-bold">
					{m.folio_related()}
				</h2>
				<div class="mt-8 flex flex-col gap-5">
					{#each data.folio.soulers as souler (souler.id)}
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
										class="mt-3 line-clamp-3 whitespace-pre-line text-sm leading-7 text-muted-foreground"
									>
										{souler.introduction}
									</p>
									<Button
										variant="link"
										size="sm"
										class="mt-2 h-auto px-0"
										onclick={() => openSoulerDetails(souler)}
										aria-haspopup="dialog"
									>
										{m.folio_expand()}
										<ArrowRight data-icon="inline-end" />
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

{#if selectedSouler}
	{#if isMobile.current}
		<Drawer.Root bind:open={soulerDetailsOpen}>
			<Drawer.Content class="max-h-[85vh] rounded-t-3xl border-border/25">
				<Drawer.Header class="px-6 pt-6 pb-5 text-left">
					<Drawer.Title class="font-serif text-2xl font-semibold tracking-wide">
						{selectedSouler.name}
					</Drawer.Title>
				</Drawer.Header>
				{@render soulerIntroduction(selectedSouler)}
			</Drawer.Content>
		</Drawer.Root>
	{:else}
		<Dialog.Root bind:open={soulerDetailsOpen}>
			<Dialog.Content
				class="max-h-[80vh] gap-5 overflow-hidden p-0 sm:max-w-xl"
				closeLabel={m.dialog_close()}
			>
				<Dialog.Header class="px-7 pt-7">
					<Dialog.Title class="font-serif text-2xl font-semibold tracking-wide">
						{selectedSouler.name}
					</Dialog.Title>
				</Dialog.Header>
				{@render soulerIntroduction(selectedSouler)}
			</Dialog.Content>
		</Dialog.Root>
	{/if}
{/if}

<AuthDialog bind:open={authOpen} onsuccess={handleAuthSuccess} />
