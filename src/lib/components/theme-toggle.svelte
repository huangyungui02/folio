<script lang="ts">
	import { onMount } from 'svelte';
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import Monitor from '@lucide/svelte/icons/monitor';
	import { m } from '$lib/paraglide/messages.js';
	import { Button } from '$lib/components/ui/button';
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
		variant?: 'button' | 'switch';
		class?: string;
	} = $props();

	let lightLabel = $derived(toLightLabel ?? m.theme_to_light());
	let darkLabel = $derived(toDarkLabel ?? m.theme_to_dark());
	
	let theme = $state<'light' | 'dark' | 'system'>('system');
	let mediaQuery = $state<MediaQueryList | null>(null);

	const modeIcons = {
		light: Sun,
		system: Monitor,
		dark: Moon
	};

	const modeLabels = $derived({
		light: m.theme_light(),
		system: m.theme_system(),
		dark: m.theme_dark()
	});

	function applyTheme(currentTheme: 'light' | 'dark' | 'system') {
		let isDark = false;
		if (currentTheme === 'system') {
			isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		} else {
			isDark = currentTheme === 'dark';
		}
		document.documentElement.classList.toggle('dark', isDark);
	}

	function setMode(newTheme: 'light' | 'dark' | 'system') {
		theme = newTheme;
		localStorage.setItem('folio-theme', newTheme);
		applyTheme(newTheme);
	}

	function handleSystemChange(e: MediaQueryListEvent) {
		if (theme === 'system') {
			document.documentElement.classList.toggle('dark', e.matches);
		}
	}

	onMount(() => {
		const stored = localStorage.getItem('folio-theme') as 'light' | 'dark' | 'system' | null;
		if (stored === 'light' || stored === 'dark' || stored === 'system') {
			theme = stored;
		} else {
			const hasDarkClass = document.documentElement.classList.contains('dark');
			theme = hasDarkClass ? 'dark' : 'light';
		}
		applyTheme(theme);

		mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
		mediaQuery.addEventListener('change', handleSystemChange);

		return () => {
			if (mediaQuery) {
				mediaQuery.removeEventListener('change', handleSystemChange);
			}
		};
	});
</script>

{#if variant === 'switch'}
	<div
		class={cn(
			"relative flex h-9 w-full rounded-xl border border-border/15 bg-secondary/30 p-1 select-none",
			className
		)}
	>
		<!-- Sliding active indicator background -->
		<div
			class="absolute top-1 bottom-1 rounded-lg bg-background border border-border/15 shadow-2xs transition-all duration-300 ease-out"
			style="
				left: calc({theme === 'light' ? 0 : theme === 'system' ? 1 : 2} * 33.333% + 4px);
				width: calc(33.333% - 8px);
			"
		></div>
		
		<!-- Three segments -->
		{#each ['light', 'system', 'dark'] as mode}
			{@const IconComponent = modeIcons[mode as 'light' | 'system' | 'dark']}
			<button
				type="button"
				class={cn(
					"relative z-10 flex flex-1 items-center justify-center py-1 text-xs font-medium transition-colors duration-250 outline-none cursor-pointer rounded-lg",
					theme === mode ? "text-foreground animate-in fade-in zoom-in-95 duration-200" : "text-muted-foreground/75 hover:text-foreground/90"
				)}
				onclick={() => setMode(mode as 'light' | 'dark' | 'system')}
				title={modeLabels[mode as 'light' | 'system' | 'dark']}
				aria-label={modeLabels[mode as 'light' | 'system' | 'dark']}
			>
				<IconComponent class="size-4" strokeWidth={1.8} />
			</button>
		{/each}
	</div>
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
		onclick={() => setMode(theme === 'dark' ? 'light' : 'dark')}
	>
		{#if theme === 'dark'}
			<Sun class="size-3.5" data-icon={showLabel ? 'inline-start' : undefined} />
		{:else}
			<Moon class="size-3.5" data-icon={showLabel ? 'inline-start' : undefined} />
		{/if}
		{#if showLabel}
			<span>{theme === 'dark' ? m.theme_light() : m.theme_dark()}</span>
		{/if}
	</Button>
{/if}
