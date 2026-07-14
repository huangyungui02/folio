<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Pathname } from '$app/types';
	import { getLocale, localizeHref, setLocale } from '$lib/paraglide/runtime';
	import { m } from '$lib/paraglide/messages.js';
	import { Button } from '$lib/components/ui/button';
	import Languages from '@lucide/svelte/icons/languages';

	let { showLabel = false }: { showLabel?: boolean } = $props();

	const targetLocale = $derived(getLocale() === 'zh-Hans' ? 'en' : 'zh-Hans');
	const localizedPath = $derived(
		localizeHref(page.url.pathname, { locale: targetLocale }) as Pathname
	);
	const href = $derived(`${resolve(localizedPath)}${page.url.search}`);

	function switchLocale(event: MouseEvent) {
		event.preventDefault();
		setLocale(targetLocale);
	}
</script>

<Button
	variant="ghost"
	size="sm"
	class={showLabel ? 'w-full justify-start rounded-lg px-3' : 'rounded-full px-2 text-xs'}
	{href}
	onclick={switchLocale}
	aria-label={m.language_switch()}
>
	{#if showLabel}<Languages data-icon="inline-start" />{/if}
	{showLabel
		? targetLocale === 'en'
			? 'English'
			: '中文'
		: getLocale() === 'zh-Hans'
			? 'EN'
			: '中'}
</Button>
