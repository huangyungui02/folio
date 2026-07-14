<script lang="ts">
	import { onMount } from 'svelte';
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import { m } from '$lib/paraglide/messages.js';
	import { Button } from '$lib/components/ui/button';

	let { toLightLabel, toDarkLabel }: { toLightLabel?: string; toDarkLabel?: string } = $props();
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
	variant="outline"
	size="icon-sm"
	class="rounded-full bg-background/70 backdrop-blur"
	aria-label={isDark ? lightLabel : darkLabel}
	title={isDark ? lightLabel : darkLabel}
	onclick={toggleTheme}
>
	{#if isDark}<Sun />{:else}<Moon />{/if}
</Button>
