<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import * as Drawer from '$lib/components/ui/drawer';
	import { Spinner } from '$lib/components/ui/spinner';
	import { IsMobile } from '$lib/hooks/is-mobile.svelte';
	import { m } from '$lib/paraglide/messages.js';
	import type { RunSummary } from './experience-types';

	let {
		open = $bindable(),
		history,
		currentRunId,
		isLoading,
		error,
		onLoadRun,
		formatTime
	}: {
		open: boolean;
		history: RunSummary[];
		currentRunId: string | null;
		isLoading: boolean;
		error: string | null;
		onLoadRun: (id: string) => void;
		formatTime: (value: string) => string;
	} = $props();

	const isMobile = new IsMobile();
</script>

<Drawer.Root bind:open direction={isMobile.current ? 'bottom' : 'right'}>
	<Drawer.Content class="w-full">
		<Drawer.Header>
			<Drawer.Title class="font-serif text-lg tracking-wide">
				{m.experience_history_title()}
			</Drawer.Title>
		</Drawer.Header>
		<div class="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-5">
			{#if isLoading && !history.length}
				<div class="flex flex-1 items-center justify-center py-12"><Spinner /></div>
			{:else if error && !history.length}
				<p class="px-4 py-8 text-center text-sm text-muted-foreground">{error}</p>
			{:else if !history.length}
				<p class="px-4 py-8 text-center text-sm text-muted-foreground">
					{m.experience_history_empty()}
				</p>
			{:else}
				<div class="grid grid-cols-1 gap-2.5">
					{#each history as run (run.id)}
						<Button
							variant="ghost"
							class={[
								'relative h-auto w-full items-stretch justify-start overflow-hidden rounded-xl border px-4 py-3.5 text-left font-serif shadow-none transition-all duration-300',
								run.id === currentRunId
									? 'border-primary/25 bg-primary/[0.06] hover:bg-primary/[0.08]'
									: 'border-border/55 bg-background/35 hover:border-border hover:bg-muted/45'
							]}
							onclick={() => onLoadRun(run.id)}
							aria-current={run.id === currentRunId ? 'true' : undefined}
						>
							<span class="flex min-w-0 flex-1 flex-col self-stretch">
								{#if run.state}
									<span
										class="line-clamp-2 block text-sm leading-relaxed font-light whitespace-normal text-foreground/80"
									>
										{run.state}
									</span>
								{/if}
								<span
									class="mt-auto flex items-center justify-between gap-3 pt-2 text-[11px] tracking-wide text-muted-foreground/80"
								>
									<span>{formatTime(run.updatedAt)}</span>
									<span>{run.turnCount} {m.experience_turn_unit()}</span>
								</span>
							</span>
						</Button>
					{/each}
				</div>
			{/if}
		</div>
	</Drawer.Content>
</Drawer.Root>
