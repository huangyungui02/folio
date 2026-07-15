<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Pathname } from '$app/types';
	import { getLocale, localizeHref, setLocale, locales } from '$lib/paraglide/runtime';
	import { m } from '$lib/paraglide/messages.js';
	import { Button } from '$lib/components/ui/button';
	import Languages from '@lucide/svelte/icons/languages';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Check from '@lucide/svelte/icons/check';
	import { cn } from '$lib/utils.js';

	let {
		class: className = ''
	}: {
		class?: string;
	} = $props();

	let isOpen = $state(false);
	const currentLocale = $derived(getLocale());

	const localeNames: Record<string, string> = {
		'en': 'English',
		'zh-Hans': '简体中文'
	};

	const getHrefForLocale = (targetLocale: string) => {
		const localizedPath = localizeHref(page.url.pathname, { locale: targetLocale }) as Pathname;
		return `${resolve(localizedPath)}${page.url.search}`;
	};

	function switchLocale(locale: string, event: MouseEvent) {
		event.preventDefault();
		setLocale(locale as any);
		isOpen = false;
	}
</script>

<div class="relative flex-1">
	{#if isOpen}
		<!-- Transparent backdrop to close dropdown on click outside -->
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="fixed inset-0 z-45" onclick={() => (isOpen = false)}></div>
	{/if}

	<Button
		variant="ghost"
		size="sm"
		class={cn(
			'w-full justify-between gap-2 rounded-xl border border-border/15 bg-secondary/30 text-[13px] font-medium text-muted-foreground hover:bg-secondary/50 hover:text-foreground transition-all duration-300 h-9 px-3 shadow-2xs',
			className
		)}
		onclick={() => (isOpen = !isOpen)}
		aria-expanded={isOpen}
		aria-label={m.language_switch()}
	>
		<div class="flex items-center gap-2 min-w-0">
			<Languages class="size-3.5 shrink-0" />
			<span class="truncate">{localeNames[currentLocale] || currentLocale.toUpperCase()}</span>
		</div>
		<ChevronDown class="size-3.5 text-muted-foreground/60 transition-transform duration-300 {isOpen ? 'rotate-180' : ''}" />
	</Button>

	{#if isOpen}
		<div
			class="absolute bottom-full mb-2 left-0 w-full min-w-[140px] rounded-xl border border-border/20 bg-card p-1.5 shadow-md backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-200 z-50"
		>
			{#each locales as locale (locale)}
				<a
					href={getHrefForLocale(locale)}
					onclick={(e) => switchLocale(locale, e)}
					class={cn(
						"flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer",
						locale === currentLocale
							? "bg-sidebar-accent text-sidebar-accent-foreground"
							: "text-muted-foreground hover:bg-accent hover:text-foreground"
					)}
				>
					<span>{localeNames[locale] || locale.toUpperCase()}</span>
					{#if locale === currentLocale}
						<Check class="size-3.5 text-primary" strokeWidth={2.5} />
					{/if}
				</a>
			{/each}
		</div>
	{/if}
</div>
