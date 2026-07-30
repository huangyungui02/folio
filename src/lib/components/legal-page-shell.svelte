<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import type { Snippet } from 'svelte';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { localizeHref } from '$lib/paraglide/runtime';
	import FolioMark from '$lib/components/folio-mark.svelte';

	let {
		title,
		description,
		children
	}: {
		title: string;
		description: string;
		children: Snippet;
	} = $props();
</script>

<main class="min-h-screen bg-background px-5 py-8 text-foreground sm:px-8 sm:py-12">
	<div class="mx-auto w-full max-w-3xl">
		<header class="mb-14 flex items-center justify-between">
			<a
				href={resolve(localizeHref('/') as Pathname)}
				class="flex items-center gap-2 font-serif text-2xl font-semibold tracking-normal"
				aria-label="Folio home"
			>
				<span class="flex size-7 items-center justify-center"><FolioMark /></span>
				<span>Folio</span>
			</a>

			<a
				href={resolve(localizeHref('/account') as Pathname)}
				class="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
			>
				<ArrowLeft class="size-3.5" strokeWidth={1.7} />
				Back
			</a>
		</header>

		<article>
			<div class="mb-12 border-b border-border/40 pb-10">
				<p class="mb-3 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
					Legal
				</p>
				<h1 class="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
				<p class="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">{description}</p>
				<p class="mt-4 text-xs text-muted-foreground/75">Effective July 31, 2026</p>
			</div>

			<div
				class="space-y-10 text-[15px] leading-7 text-foreground/80 [&_a]:underline [&_a]:decoration-border [&_a]:underline-offset-4 [&_a]:transition-colors hover:[&_a]:text-foreground [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground [&_li]:pl-1 [&_p+p]:mt-4 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5"
			>
				{@render children()}
			</div>
		</article>

		<footer
			class="mt-16 flex flex-wrap gap-x-5 gap-y-2 border-t border-border/40 py-8 text-xs text-muted-foreground"
		>
			<a href={resolve(localizeHref('/privacy') as Pathname)}>Privacy Policy</a>
			<a href={resolve(localizeHref('/terms') as Pathname)}>Terms of Service</a>
			<span>© 2026 Folio</span>
		</footer>
	</div>
</main>
