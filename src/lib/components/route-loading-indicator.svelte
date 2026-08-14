<script lang="ts">
	import { navigating } from '$app/state';
	import { fade } from 'svelte/transition';
	import { Skeleton } from '$lib/components/ui/skeleton';

	const isChangingPage = $derived(
		Boolean(navigating.to && navigating.from?.url.pathname !== navigating.to.url.pathname)
	);
</script>

{#if isChangingPage}
	<div
		class="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5"
		role="progressbar"
		aria-label="Loading page"
		in:fade={{ delay: 160, duration: 120 }}
		out:fade={{ duration: 100 }}
	>
		<Skeleton class="h-full w-full rounded-none" />
	</div>
{/if}
