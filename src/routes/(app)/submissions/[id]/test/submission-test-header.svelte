<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import BackButton from '$lib/components/back-button.svelte';
	import FolioPageHeader from '$lib/components/folio-page-header.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import Image from '@lucide/svelte/icons/image';
	import MoreHorizontal from '@lucide/svelte/icons/more-horizontal';
	import Music2 from '@lucide/svelte/icons/music-2';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import { onDestroy } from 'svelte';

	let {
		folio,
		isBusy,
		backgroundVisible = $bindable(),
		onRestart
	}: {
		folio: {
			id: string;
			title: string;
			imageLandscapeUrl: string | null;
			imagePortraitUrl: string | null;
			bgmUrl: string | null;
		};
		isBusy: boolean;
		backgroundVisible: boolean;
		onRestart: () => void;
	} = $props();

	const submissionHref = $derived(resolve(localizeHref(`/submissions/${folio.id}`) as Pathname));
	let bgmElement = $state<HTMLAudioElement | null>(null);
	let bgmPlaying = $state(false);

	onDestroy(() => bgmElement?.pause());

	async function toggleBgm() {
		if (!bgmElement) return;
		if (bgmPlaying) return bgmElement.pause();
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

<FolioPageHeader>
	<div class="flex min-w-0 items-center gap-3">
		<BackButton
			fallbackHref={submissionHref}
			variant="glass"
			size="icon"
			class="rounded-full"
			aria-label={m.submission_test_back()}
		/>
		<span class="truncate font-serif text-lg font-normal tracking-widest text-foreground/90">
			{folio.title}
		</span>
	</div>
	{#snippet actions()}
		<div class="flex shrink-0 items-center gap-1.5">
			{#if folio.bgmUrl}
				<Button
					variant="glass"
					size="icon"
					class="rounded-full"
					onclick={toggleBgm}
					aria-label={bgmPlaying ? m.experience_music_off() : m.experience_music_on()}
					aria-pressed={bgmPlaying}
					title={bgmPlaying ? m.experience_music_off() : m.experience_music_on()}
				>
					<Music2 />
				</Button>
			{/if}
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="glass"
							size="icon"
							class="rounded-full"
							aria-label={m.experience_more()}
							title={m.experience_more()}
						>
							<MoreHorizontal />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" class="w-48">
					<DropdownMenu.Group>
						<DropdownMenu.Item disabled={isBusy} onSelect={onRestart}>
							<RotateCcw />
							{m.submission_test_restart()}
						</DropdownMenu.Item>
						{#if folio.imagePortraitUrl || folio.imageLandscapeUrl}
							<DropdownMenu.CheckboxItem bind:checked={backgroundVisible}>
								<Image />
								{m.experience_background()}
							</DropdownMenu.CheckboxItem>
						{/if}
					</DropdownMenu.Group>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</div>
	{/snippet}
</FolioPageHeader>
