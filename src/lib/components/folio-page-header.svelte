<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		children,
		actions
	}: {
		children: Snippet;
		actions?: Snippet;
	} = $props();
</script>

<header
	class="folio-page-header pointer-events-none fixed inset-x-0 top-0 z-20 pb-4 pt-[env(safe-area-inset-top)]"
>
	<div
		class="pointer-events-auto relative mx-auto flex h-20 w-full max-w-4xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12"
	>
		<div class="min-w-0">{@render children()}</div>
		{#if actions}
			<div class="shrink-0">{@render actions()}</div>
		{/if}
	</div>
</header>

<style>
	.folio-page-header::before {
		position: absolute;
		inset: 0 0 -1.5rem;
		content: '';
		pointer-events: none;
		backdrop-filter: blur(10px) saturate(115%);
		mask-image: linear-gradient(to bottom, black 0%, black 55%, transparent 100%);
	}
</style>
