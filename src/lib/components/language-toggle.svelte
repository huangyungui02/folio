<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Pathname } from '$app/types';
	import { getLocale, localizeHref, setLocale } from '$lib/paraglide/runtime';
	import { m } from '$lib/paraglide/messages.js';
	import { Button } from '$lib/components/ui/button';

	const targetLocale = $derived(getLocale() === 'zh-hans' ? 'en' : 'zh-hans');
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
	class="rounded-full px-2 text-xs"
	{href}
	onclick={switchLocale}
	aria-label={m.language_switch()}
>
	{getLocale() === 'zh-hans' ? 'EN' : '中'}
</Button>
