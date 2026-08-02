<script lang="ts">
	import { onMount } from 'svelte';
	import Monitor from '@lucide/svelte/icons/monitor';
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import { m } from '$lib/paraglide/messages.js';
	import { Button } from '$lib/components/ui/button';
	import * as ToggleGroup from '$lib/components/ui/toggle-group';
	import { cn } from '$lib/utils.js';

	let {
		toLightLabel,
		toDarkLabel,
		showLabel = false,
		variant = 'button',
		class: className = ''
	}: {
		toLightLabel?: string;
		toDarkLabel?: string;
		showLabel?: boolean;
		variant?: 'button' | 'ghost';
		class?: string;
	} = $props();

	let lightLabel = $derived(toLightLabel ?? m.theme_to_light());
	let darkLabel = $derived(toDarkLabel ?? m.theme_to_dark());
	const themeOptionClass =
		'size-8 min-w-8 px-0 text-muted-foreground/50 hover:bg-transparent hover:text-foreground/80 data-[state=on]:bg-transparent data-[state=on]:text-foreground';

	let mode = $state<'light' | 'dark' | 'system'>('system');
	let systemTheme = $state<'light' | 'dark'>('light');

	let theme = $derived(mode === 'system' ? systemTheme : mode);

	function applyTheme() {
		const actualTheme = mode === 'system' ? systemTheme : mode;
		document.documentElement.classList.toggle('dark', actualTheme === 'dark');
	}

	function updateTheme(targetMode: 'light' | 'dark' | 'system') {
		mode = targetMode;
		localStorage.setItem('folio-theme-mode', targetMode);
		applyTheme();
	}

	function toggleTheme() {
		const nextMode = theme === 'light' ? 'dark' : 'light';
		updateTheme(nextMode);
	}

	function selectTheme(value: string) {
		if (value === 'light' || value === 'dark' || value === 'system') updateTheme(value);
	}

	onMount(() => {
		if (typeof window !== 'undefined') {
			const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
			systemTheme = mediaQuery.matches ? 'dark' : 'light';

			const stored = localStorage.getItem('folio-theme-mode') as 'light' | 'dark' | 'system' | null;

			mode = stored || 'system';
			applyTheme();

			const handler = (e: MediaQueryListEvent) => {
				systemTheme = e.matches ? 'dark' : 'light';
				if (mode === 'system') {
					applyTheme();
				}
			};
			mediaQuery.addEventListener('change', handler);
			return () => mediaQuery.removeEventListener('change', handler);
		}
	});
</script>

{#if variant === 'ghost'}
	<ToggleGroup.Root
		type="single"
		value={mode}
		onValueChange={selectTheme}
		size="sm"
		spacing={1}
		class={cn('h-9', className)}
	>
		<ToggleGroup.Item
			value="light"
			aria-label={m.theme_light()}
			title={m.theme_light()}
			class={themeOptionClass}
		>
			<Sun strokeWidth={1.6} />
		</ToggleGroup.Item>
		<ToggleGroup.Item
			value="dark"
			aria-label={m.theme_dark()}
			title={m.theme_dark()}
			class={themeOptionClass}
		>
			<Moon strokeWidth={1.6} />
		</ToggleGroup.Item>
		<ToggleGroup.Item
			value="system"
			aria-label={m.theme_system()}
			title={m.theme_system()}
			class={themeOptionClass}
		>
			<Monitor strokeWidth={1.6} />
		</ToggleGroup.Item>
	</ToggleGroup.Root>
{:else}
	<!-- Simple button toggle (fallback for admin) -->
	<Button
		variant={showLabel ? 'ghost' : 'outline'}
		size={showLabel ? 'sm' : 'icon-sm'}
		class={cn(
			showLabel
				? 'w-full justify-center gap-2 rounded-xl border border-border/15 bg-secondary/30 text-[13px] font-medium text-muted-foreground hover:bg-secondary/50 hover:text-foreground transition-all duration-300 h-9 shadow-2xs'
				: 'rounded-full bg-background/70 backdrop-blur hover:bg-background/90 border-border/40 transition-all duration-300',
			className
		)}
		aria-label={theme === 'dark' ? lightLabel : darkLabel}
		title={theme === 'dark' ? lightLabel : darkLabel}
		onclick={toggleTheme}
	>
		{#if theme === 'dark'}
			<Sun data-icon={showLabel ? 'inline-start' : undefined} />
		{:else}
			<Moon data-icon={showLabel ? 'inline-start' : undefined} />
		{/if}
		{#if showLabel}
			<span>{theme === 'dark' ? m.theme_light() : m.theme_dark()}</span>
		{/if}
	</Button>
{/if}
