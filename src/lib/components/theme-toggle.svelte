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
		variant?: 'button' | 'ghost' | 'tabs';
		class?: string;
	} = $props();

	let lightLabel = $derived(toLightLabel ?? m.theme_to_light());
	let darkLabel = $derived(toDarkLabel ?? m.theme_to_dark());
	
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

	onMount(() => {
		if (typeof window !== 'undefined') {
			const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
			systemTheme = mediaQuery.matches ? 'dark' : 'light';

			const stored = localStorage.getItem('folio-theme-mode') as 'light' | 'dark' | 'system' | null;
			const oldStored = localStorage.getItem('folio-theme') as 'light' | 'dark' | null;
			
			mode = stored || oldStored || 'system';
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

{#if variant === 'tabs'}
	<div class={cn("flex w-full h-10 items-center justify-between rounded-xl border border-border/15 bg-secondary/30 p-1", className)}>
		<button
			type="button"
			class={cn(
				"flex flex-1 h-full items-center justify-center rounded-lg transition-all duration-300",
				mode === 'light'
					? "bg-background text-foreground shadow-xs border border-border/10"
					: "text-muted-foreground/80 hover:text-foreground bg-transparent border-none shadow-none cursor-pointer"
			)}
			onclick={() => updateTheme('light')}
			title={lightLabel}
			aria-label={lightLabel}
		>
			<Sun class="size-[17px]" strokeWidth={1.8} />
		</button>
		<button
			type="button"
			class={cn(
				"flex flex-1 h-full items-center justify-center rounded-lg transition-all duration-300",
				mode === 'dark'
					? "bg-background text-foreground shadow-xs border border-border/10"
					: "text-muted-foreground/80 hover:text-foreground bg-transparent border-none shadow-none cursor-pointer"
			)}
			onclick={() => updateTheme('dark')}
			title={darkLabel}
			aria-label={darkLabel}
		>
			<Moon class="size-[17px]" strokeWidth={1.8} />
		</button>
		<button
			type="button"
			class={cn(
				"flex flex-1 h-full items-center justify-center rounded-lg transition-all duration-300",
				mode === 'system'
					? "bg-background text-foreground shadow-xs border border-border/10"
					: "text-muted-foreground/80 hover:text-foreground bg-transparent border-none shadow-none cursor-pointer"
			)}
			onclick={() => updateTheme('system')}
			title={m.theme_system()}
			aria-label={m.theme_system()}
		>
			<Monitor class="size-[17px]" strokeWidth={1.8} />
		</button>
	</div>
{:else}
	{#if variant === 'ghost'}
		<Button
			variant="ghost"
			size="icon-sm"
			class={cn(
				'rounded-xl text-muted-foreground/85 hover:bg-sidebar-accent/60 hover:text-foreground transition-all duration-300 size-9 shadow-none border-none',
				className
			)}
			aria-label={theme === 'dark' ? lightLabel : darkLabel}
			title={theme === 'dark' ? lightLabel : darkLabel}
			onclick={toggleTheme}
		>
			{#if theme === 'dark'}
				<Sun class="size-[17px]" strokeWidth={1.8} />
			{:else}
				<Moon class="size-[17px]" strokeWidth={1.8} />
			{/if}
		</Button>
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
				<Sun class="size-3.5" data-icon={showLabel ? 'inline-start' : undefined} />
			{:else}
				<Moon class="size-3.5" data-icon={showLabel ? 'inline-start' : undefined} />
			{/if}
			{#if showLabel}
				<span>{theme === 'dark' ? m.theme_light() : m.theme_dark()}</span>
			{/if}
		</Button>
	{/if}
{/if}
