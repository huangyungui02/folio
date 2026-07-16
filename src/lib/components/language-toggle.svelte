<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Pathname } from '$app/types';
	import { getLocale, localizeHref, setLocale, locales } from '$lib/paraglide/runtime';
	import { m } from '$lib/paraglide/messages.js';
	import { Button } from '$lib/components/ui/button';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Check from '@lucide/svelte/icons/check';
	import { cn } from '$lib/utils.js';
	import { localeNames } from '$lib/language';
	import type { Locale } from '$lib/paraglide/runtime';

	let {
		class: className = ''
	}: {
		class?: string;
	} = $props();

	let isOpen = $state(false);
	const currentLocale = $derived(getLocale());

	const getHrefForLocale = (targetLocale: Locale) => {
		const localizedPath = localizeHref(page.url.pathname, { locale: targetLocale }) as Pathname;
		return `${resolve(localizedPath)}${page.url.search}`;
	};

	function switchLocale(locale: Locale, event: MouseEvent) {
		event.preventDefault();
		setLocale(locale);
		isOpen = false;
	}
</script>

<div class="relative ml-auto">
	{#if isOpen}
		<!-- Transparent backdrop to close dropdown on click outside -->
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="fixed inset-0 z-45" onclick={() => (isOpen = false)}></div>
	{/if}

	<Button
		variant="ghost"
		class={cn(
			'h-9 w-auto justify-end gap-2 rounded-xl px-2.5 text-sm font-normal text-muted-foreground shadow-none',
			className
		)}
		onclick={() => (isOpen = !isOpen)}
		aria-expanded={isOpen}
		aria-label={m.language_switch()}
	>
		<span class="truncate">{localeNames[currentLocale]}</span>
		<ChevronDown
			data-icon="inline-end"
			class="text-muted-foreground/50 transition-transform duration-300 {isOpen
				? 'rotate-180'
				: ''}"
			strokeWidth={1.7}
		/>
	</Button>

	{#if isOpen}
		<div
			class="absolute right-0 bottom-full z-50 mb-2 w-40 rounded-xl border border-border/20 bg-card p-1.5 shadow-md backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-200"
		>
			{#each locales as locale (locale)}
				<a
					href={getHrefForLocale(locale)}
					onclick={(e) => switchLocale(locale, e)}
					class={cn(
						'flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer',
						locale === currentLocale
							? 'bg-sidebar-accent text-sidebar-accent-foreground'
							: 'text-muted-foreground hover:bg-accent hover:text-foreground'
					)}
				>
					<span>{localeNames[locale]}</span>
					{#if locale === currentLocale}
						<Check class="size-3.5 text-primary" strokeWidth={2.5} />
					{/if}
				</a>
			{/each}
		</div>
	{/if}
</div>
