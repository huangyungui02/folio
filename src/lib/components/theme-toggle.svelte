<script lang="ts">
	import { onMount } from 'svelte';
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import { m } from '$lib/paraglide/messages.js';
	import { Button } from '$lib/components/ui/button';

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
	aria-label={isDark ? m.theme_to_light() : m.theme_to_dark()}
	title={isDark ? m.theme_to_light() : m.theme_to_dark()}
	onclick={toggleTheme}
>
	{#if isDark}<Sun />{:else}<Moon />{/if}
</Button>
