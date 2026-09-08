<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import Check from '@lucide/svelte/icons/check';
	import Clipboard from '@lucide/svelte/icons/clipboard';
	import KeyRound from '@lucide/svelte/icons/key-round';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { Spinner } from '$lib/components/ui/spinner';
	import * as ToggleGroup from '$lib/components/ui/toggle-group';
	import { m } from '$lib/paraglide/messages';
	import { toast } from 'svelte-sonner';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let days = $state('7');
	let generating = $state(false);

	const generateCode: SubmitFunction = () => {
		generating = true;
		return async ({ result, update }) => {
			generating = false;
			await update({ reset: false, invalidateAll: false });
			if (result.type === 'failure')
				toast.error(result.data?.message ?? m.admin_code_generation_failed());
		};
	};

	async function copyCode() {
		if (!form || !('code' in form) || typeof form.code !== 'string') return;
		await navigator.clipboard.writeText(form.code);
		toast.success(m.admin_code_copied());
	}
</script>

<svelte:head>
	<title>{m.admin_access_code()} · {m.admin_studio()}</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section
	class="h-full min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-background px-5 py-10 sm:px-8 sm:py-16"
>
	<div class="mx-auto flex w-full max-w-2xl flex-col gap-8">
		<header>
			<p class="text-xs tracking-[0.2em] text-muted-foreground uppercase">{m.admin_studio()}</p>
			<h1 class="mt-1 font-serif text-3xl">{m.admin_generate_code()}</h1>
		</header>

		<Card.Root>
			<Card.Header>
				<Card.Title>{m.admin_duration_days()}</Card.Title>
				<Card.Description>{m.admin_code_storage_hint()}</Card.Description>
			</Card.Header>
			<Card.Content>
				<form method="POST" action="?/generateCode" use:enhance={generateCode}>
					<Field.FieldGroup>
						<Field.Field>
							<Field.FieldLabel>{m.admin_quick_select()}</Field.FieldLabel>
							<ToggleGroup.Root type="single" bind:value={days} variant="outline" spacing={2}>
								<ToggleGroup.Item value="7">{m.admin_days({ days: 7 })}</ToggleGroup.Item>
								<ToggleGroup.Item value="30">{m.admin_days({ days: 30 })}</ToggleGroup.Item>
							</ToggleGroup.Root>
						</Field.Field>
						<Field.Field>
							<Field.FieldLabel for="days">{m.admin_custom_days()}</Field.FieldLabel>
							<Input
								id="days"
								name="days"
								type="number"
								min="1"
								max="365"
								step="1"
								bind:value={days}
								required
							/>
							<Field.FieldDescription>{m.admin_days_range()}</Field.FieldDescription>
						</Field.Field>
						<Field.Field orientation="horizontal">
							<Button type="submit" disabled={generating}>
								{#if generating}
									<Spinner data-icon="inline-start" />
								{:else}
									<KeyRound data-icon="inline-start" />
								{/if}
								{generating ? m.admin_generating() : m.admin_generate_code()}
							</Button>
						</Field.Field>
					</Field.FieldGroup>
				</form>
			</Card.Content>
		</Card.Root>

		{#if form && 'code' in form && typeof form.code === 'string'}
			<Card.Root>
				<Card.Header>
					<Card.Title>{m.admin_code_generated()}</Card.Title>
					<Card.Description
						>{m.admin_code_details({ days: form.days, length: 20 })}</Card.Description
					>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					<Alert.Root>
						<Check />
						<Alert.Title>{m.admin_save_now()}</Alert.Title>
						<Alert.Description>{m.admin_code_recovery_warning()}</Alert.Description>
					</Alert.Root>
					<code class="rounded-lg bg-muted p-4 text-center text-lg tracking-wider">{form.code}</code
					>
				</Card.Content>
				<Card.Footer>
					<Button type="button" variant="outline" onclick={copyCode}>
						<Clipboard data-icon="inline-start" />
						{m.admin_copy_code()}
					</Button>
				</Card.Footer>
			</Card.Root>
		{/if}
	</div>
</section>
