<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import type { Snippet } from 'svelte';
	import { Button, type ButtonProps } from '$lib/components/ui/button';
	import { localizeHref } from '$lib/paraglide/runtime';

	type Props = Omit<ButtonProps, 'children' | 'href' | 'onclick'> & { children?: Snippet };

	let { children, ...props }: Props = $props();
	const homeHref = resolve(localizeHref('/') as Pathname);
	let canGoBackWithinSite = false;

	afterNavigate(({ from, type }) => {
		const previousUrl =
			from?.url ?? (type === 'enter' && document.referrer ? new URL(document.referrer) : null);

		canGoBackWithinSite = history.length > 1 && previousUrl?.origin === location.origin;
	});

	function goBack(event: MouseEvent) {
		if (!canGoBackWithinSite) return;

		event.preventDefault();
		history.back();
	}
</script>

<Button href={homeHref} onclick={goBack} {...props}>
	<ArrowLeft data-icon={children ? 'inline-start' : undefined} />
	{@render children?.()}
</Button>
