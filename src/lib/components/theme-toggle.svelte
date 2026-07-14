<script lang="ts">
	import { onMount } from 'svelte';
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import { m } from '$lib/paraglide/messages.js';
	import { Button } from '$lib/components/ui/button';

	let {
		toLightLabel,
		toDarkLabel,
		showLabel = false
	}: { toLightLabel?: string; toDarkLabel?: string; showLabel?: boolean } = $props();
	let lightLabel = $derived(toLightLabel ?? m.theme_to_light());
	let darkLabel = $derived(toDarkLabel ?? m.theme_to_dark());
	let isDark = $state(false);

	onMount(() => {
		isDark = document.documentElement.classList.contains('dark');
	});

	function toggleTheme() {
		isDark = !isDark;
		document.documentElement.classList.toggle('dark', isDark);
		localStorage.setItem('folio-theme', isDark ? 'dark' : 'light');
	}
</script>

<Button
	variant={showLabel ? 'ghost' : 'outline'}
	size={showLabel ? 'sm' : 'icon-sm'}
	class={showLabel
		? 'w-full justify-start rounded-lg px-3'
		: 'rounded-full bg-background/70 backdrop-blur'}
	aria-label={isDark ? lightLabel : darkLabel}
	title={isDark ? lightLabel : darkLabel}
	onclick={toggleTheme}
>
	{#if isDark}<Sun data-icon={showLabel ? 'inline-start' : undefined} />{:else}<Moon
			data-icon={showLabel ? 'inline-start' : undefined}
		/>{/if}
	{#if showLabel}{isDark ? m.theme_light() : m.theme_dark()}{/if}
</Button>
