<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import { m } from '$lib/paraglide/messages.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import History from '@lucide/svelte/icons/history';
	import Image from '@lucide/svelte/icons/image';
	import MoreHorizontal from '@lucide/svelte/icons/more-horizontal';
	import Music2 from '@lucide/svelte/icons/music-2';
	import Plus from '@lucide/svelte/icons/plus';
	import { onDestroy } from 'svelte';
	import type { ExperienceFolio } from './experience-types';

	let {
		folio,
		backHref,
		isBusy,
		accessActive,
		backgroundVisible = $bindable(),
		onStartNew,
		onOpenHistory
	}: {
		folio: ExperienceFolio;
		backHref: string;
		isBusy: boolean;
		accessActive: boolean;
		backgroundVisible: boolean;
		onStartNew: () => void;
		onOpenHistory: () => void;
	} = $props();

	let bgmElement = $state<HTMLAudioElement | null>(null);
	let bgmPlaying = $state(false);

	onDestroy(() => bgmElement?.pause());

	async function toggleBgm() {
		if (!bgmElement) return;
		if (bgmPlaying) {
			bgmElement.pause();
			return;
		}
		try {
			await bgmElement.play();
		} catch {
			bgmPlaying = false;
		}
	}
</script>

{#if folio.bgmUrl}
	<audio
		bind:this={bgmElement}
		src={folio.bgmUrl}
		loop
		preload="none"
		onplay={() => (bgmPlaying = true)}
		onpause={() => (bgmPlaying = false)}
	></audio>
{/if}

<header class="experience-header fixed inset-x-0 top-0 z-20 pb-4 pt-[env(safe-area-inset-top)]">
	<div
		class="relative mx-auto flex h-20 w-full max-w-[800px] items-center justify-between gap-4 px-6 sm:px-8"
	>
		<div class="flex min-w-0 items-center gap-4">
			<Button
				variant="glass"
				size="icon"
				href={backHref}
				class="rounded-full transition-transform hover:scale-105"
				aria-label={m.experience_back()}
			>
				<ArrowLeft />
			</Button>
			<span class="truncate font-serif text-lg font-normal tracking-widest text-foreground/90">
				{folio.title}
			</span>
		</div>
		<div class="flex shrink-0 items-center gap-1.5">
			{#if folio.bgmUrl}
				<Button
					variant="glass"
					size="icon"
					class={[
						'relative rounded-full transition-all hover:scale-105',
						bgmPlaying && 'bg-background/70 text-primary'
					]}
					onclick={toggleBgm}
					aria-label={bgmPlaying ? m.experience_music_off() : m.experience_music_on()}
					aria-pressed={bgmPlaying}
					title={bgmPlaying ? m.experience_music_off() : m.experience_music_on()}
				>
					<Music2 />
					{#if !bgmPlaying}
						<span
							class="pointer-events-none absolute h-px w-5 -rotate-45 bg-current opacity-70"
							aria-hidden="true"
						></span>
					{/if}
				</Button>
			{/if}
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="glass"
							size="icon"
							class="rounded-full transition-transform hover:scale-105"
							aria-label={m.experience_more()}
							title={m.experience_more()}
						>
							<MoreHorizontal />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" class="w-48">
					<DropdownMenu.Group>
						<DropdownMenu.Item disabled={isBusy || !accessActive} onSelect={onStartNew}>
							<Plus />
							{m.experience_new()}
						</DropdownMenu.Item>
						<DropdownMenu.Item disabled={isBusy} onSelect={onOpenHistory}>
							<History />
							{m.experience_history()}
						</DropdownMenu.Item>
						{#if folio.backgroundUrl}
							<DropdownMenu.CheckboxItem bind:checked={backgroundVisible}>
								<Image />
								{m.experience_background()}
							</DropdownMenu.CheckboxItem>
						{/if}
					</DropdownMenu.Group>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</div>
	</div>
</header>

<style>
	.experience-header::before {
		position: absolute;
		inset: 0 0 -1.5rem;
		content: '';
		pointer-events: none;
		backdrop-filter: blur(10px) saturate(115%);
		mask-image: linear-gradient(to bottom, black 0%, black 55%, transparent 100%);
	}
</style>
