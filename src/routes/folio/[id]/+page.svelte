<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import BarChart3 from '@lucide/svelte/icons/bar-chart-3';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import Feather from '@lucide/svelte/icons/feather';
	import Sun from '@lucide/svelte/icons/sun';
	import Waves from '@lucide/svelte/icons/waves';
	import { m } from '$lib/paraglide/messages.js';
	import { Button } from '$lib/components/ui/button';
	import LanguageToggle from '$lib/components/language-toggle.svelte';
	import ThemeToggle from '$lib/components/theme-toggle.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const difficulty = $derived(
		data.folio.themes.length > 2 ? m.folio_difficulty_intermediate() : m.folio_difficulty_intro()
	);
	const experienceItems = [
		{ label: m.folio_step_1(), icon: Waves },
		{ label: m.folio_step_2(), icon: Sun },
		{ label: m.folio_step_3(), icon: Feather }
	];
</script>

<svelte:head
	><title>{data.folio.title} · Folio</title><meta
		name="description"
		content={data.folio.description || data.folio.subtitle}
	/></svelte:head
>

<main class="min-h-screen bg-background pb-32 text-foreground">
	<div class="relative h-[280px] w-full overflow-hidden sm:h-[360px] md:h-[420px] lg:h-[480px]">
		{#if data.folio.coverUrl}<img
				src={data.folio.coverUrl}
				alt={data.folio.title}
				class="size-full object-cover object-center brightness-[0.97] transition-all duration-1000 dark:brightness-75"
			/>{:else}<div
				class="flex size-full items-center justify-center bg-gradient-to-b from-accent/30 via-accent/15 to-background"
			>
				<span class="folio-serif text-3xl italic tracking-widest text-muted-foreground/30"
					>{data.folio.title}</span
				>
			</div>{/if}
		<div
			class="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-background to-transparent"
		></div>
		<header
			class="absolute inset-x-0 top-0 z-10 flex h-20 items-center justify-between px-6 sm:px-10 lg:px-16"
		>
			<Button
				variant="ghost"
				size="icon"
				href={resolve('/')}
				class="rounded-full border border-border/20 bg-background/40 shadow-sm backdrop-blur-md transition-all hover:scale-105 hover:bg-background/60"
				aria-label={m.folio_back()}><ArrowLeft /></Button
			>
			<div class="flex gap-3">
				<Button
					variant="ghost"
					size="icon"
					class="rounded-full border border-border/20 bg-background/40 shadow-sm backdrop-blur-md"
					aria-label={m.folio_bookmark()}><Bookmark /></Button
				><LanguageToggle /><ThemeToggle />
			</div>
		</header>
	</div>

	<div class="relative z-10 mx-auto -mt-16 max-w-[800px] px-6 sm:px-8">
		<h1
			class="folio-serif animate-fade-in-up text-4xl font-bold leading-[1.15] tracking-tight sm:text-5xl md:text-6xl"
		>
			{data.folio.title}
		</h1>
		<div
			class="animate-fade-in-up delay-100 mt-8 flex flex-wrap items-center gap-x-8 gap-y-4 border-y border-border/30 py-6 font-serif text-sm text-muted-foreground/90"
		>
			<div class="flex items-center gap-2.5">
				<BarChart3 strokeWidth={1.5} /><span>{m.folio_difficulty()}: {difficulty}</span>
			</div>
			<div class="flex flex-wrap items-center gap-2.5">
				<span>{m.folio_themes()}:</span>{#each data.folio.themes as theme (theme.id)}<span
						class="rounded-full border border-border/30 bg-accent/65 px-2.5 py-0.5 text-xs"
						>{theme.name}</span
					>{/each}
			</div>
		</div>

		{#if data.folio.subtitle}<blockquote
				class="animate-fade-in-up delay-200 relative my-12 overflow-hidden rounded-2xl border border-border/20 bg-secondary/35 p-6 sm:p-8"
			>
				<span class="folio-serif absolute -left-1 -top-8 text-8xl text-muted-foreground/10">“</span>
				<p
					class="relative pl-6 font-serif text-lg italic leading-relaxed text-foreground/90 sm:text-xl"
				>
					{data.folio.subtitle}
				</p>
			</blockquote>{/if}

		{#if data.folio.description}<section class="animate-fade-in-up delay-300 mt-12">
				<h2 class="folio-serif border-l-2 border-primary/50 pl-3 text-xl font-bold">
					{m.folio_about()}
				</h2>
				<p
					class="mt-6 text-justify font-serif text-base font-light leading-relaxed text-foreground/85 md:text-lg md:leading-loose"
				>
					{data.folio.description}
				</p>
			</section>{/if}

		<section class="animate-fade-in-up delay-400 mt-16 border-t border-border/20 pt-12">
			<h2 class="folio-serif border-l-2 border-primary/50 pl-3 text-xl font-bold">
				{m.folio_you_will()}
			</h2>
			<div class="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
				{#each experienceItems as item (item.label)}{@const Icon = item.icon}
					<div
						class="flex flex-col items-center gap-4 rounded-2xl border border-border/30 bg-card/20 p-6 text-center transition-all duration-300 hover:border-border/60 hover:bg-card/40"
					>
						<div class="rounded-full bg-accent/45 p-3 text-muted-foreground/75">
							<Icon strokeWidth={1.5} />
						</div>
						<span class="folio-serif text-sm font-medium text-muted-foreground/90"
							>{item.label}</span
						>
					</div>{/each}
			</div>
		</section>

		{#if data.folio.soulers.length > 0}<section
				class="animate-fade-in-up delay-500 mt-20 border-t border-border/20 pt-12"
			>
				<h2 class="folio-serif border-l-2 border-primary/50 pl-3 text-xl font-bold">
					{m.folio_related()}
				</h2>
				<div class="scrollbar-none mt-8 flex gap-5 overflow-x-auto pb-4">
					{#each data.folio.soulers as souler (souler.id)}<article
							class="group w-[160px] shrink-0 rounded-2xl border border-border/30 bg-card/15 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-border/60 hover:shadow-md"
						>
							<div
								class="relative aspect-[3/4] overflow-hidden rounded-xl border border-border/20 bg-muted/30"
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
							<div class="mt-4 text-center">
								{#if souler.englishName}<p
										class="truncate text-[11px] font-medium tracking-wider text-muted-foreground"
									>
										{souler.englishName}
									</p>{/if}
								<h3 class="folio-serif mt-1 truncate text-sm font-semibold tracking-wide">
									{souler.name}
								</h3>
							</div>
						</article>{/each}
				</div>
			</section>{/if}
	</div>

	<div class="animate-fade-in fixed inset-x-0 bottom-6 z-20 flex justify-center px-4">
		<Button
			href={resolve(`/folio/${data.folio.id}/experience`)}
			size="lg"
			class="group h-12 w-full max-w-xs rounded-full font-serif text-sm tracking-widest shadow-lg transition-all hover:scale-[1.02]"
			>{m.folio_start()}<ArrowRight
				data-icon="inline-end"
				class="transition-transform group-hover:translate-x-1"
			/></Button
		>
	</div>
</main>

<style>
	.folio-serif {
		font-family: var(--font-serif), Georgia, 'Times New Roman', serif;
	}
	.scrollbar-none {
		scrollbar-width: none;
	}
	.scrollbar-none::-webkit-scrollbar {
		display: none;
	}
	@keyframes fadeInUp {
		from {
			opacity: 0;
			transform: translateY(24px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
	@keyframes fadeIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
	.animate-fade-in-up {
		animation: fadeInUp 0.9s cubic-bezier(0.16, 1, 0.3, 1) both;
	}
	.animate-fade-in {
		animation: fadeIn 1.2s cubic-bezier(0.16, 1, 0.3, 1) both;
	}
	.delay-100 {
		animation-delay: 100ms;
	}
	.delay-200 {
		animation-delay: 200ms;
	}
	.delay-300 {
		animation-delay: 300ms;
	}
	.delay-400 {
		animation-delay: 400ms;
	}
	.delay-500 {
		animation-delay: 500ms;
	}
</style>
