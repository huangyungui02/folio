<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Pathname } from '$app/types';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import Feather from '@lucide/svelte/icons/feather';
	import { m } from '$lib/paraglide/messages.js';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { Spinner } from '$lib/components/ui/spinner';

	type AuthMode = 'signIn' | 'signUp';
	type AuthForm = { action?: AuthMode; message?: string } | null | undefined;

	let { open = $bindable(false), form }: { open?: boolean; form?: AuthForm } = $props();
	let mode = $state<AuthMode>('signIn');
	let submitting = $state(false);
	const isRegister = $derived(mode === 'signUp');
	const errorMessage = $derived(form?.action === mode ? form.message : undefined);
	const redirectTo = $derived(page.url.searchParams.get('redirectTo') ?? '');

	const handleSubmit: SubmitFunction = () => {
		submitting = true;

		return async ({ result, update }) => {
			submitting = false;

			if (result.type === 'success') {
				const target = result.data?.redirectTo;
				if (typeof target === 'string' && target) {
					await goto(resolve(target as Pathname), { invalidateAll: true });
				} else {
					await update({ reset: false });
					open = false;
				}
				return;
			}

			await update({ reset: false });
		};
	};

	function switchMode() {
		mode = isRegister ? 'signIn' : 'signUp';
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-[430px]" closeLabel={m.dialog_close()}>
		<Dialog.Header class="items-start text-left">
			<div
				class="mb-1 flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary"
			>
				<Feather />
			</div>
			<Dialog.Title class="font-serif text-2xl font-medium tracking-tight">
				{isRegister ? m.login_create_heading() : m.login_welcome()}
			</Dialog.Title>
			<Dialog.Description class="leading-relaxed">
				{isRegister ? m.login_create_copy() : m.login_welcome_copy()}
			</Dialog.Description>
		</Dialog.Header>

		{#if errorMessage}
			<Alert.Root variant="destructive" class="rounded-xl border-destructive/20 bg-destructive/5">
				<CircleX />
				<Alert.Title class="text-sm font-medium">{m.login_error_title()}</Alert.Title>
				<Alert.Description class="text-xs text-destructive/90">{errorMessage}</Alert.Description>
			</Alert.Root>
		{/if}

		<form method="POST" action={isRegister ? '?/signUp' : '?/signIn'} use:enhance={handleSubmit}>
			<input type="hidden" name="redirectTo" value={redirectTo} />
			<Field.FieldGroup>
				{#if isRegister}
					<Field.Field>
						<Field.FieldLabel for="auth-name">{m.login_name()}</Field.FieldLabel>
						<Input id="auth-name" name="name" autocomplete="name" required />
					</Field.Field>
				{/if}
				<Field.Field data-invalid={errorMessage ? true : undefined}>
					<Field.FieldLabel for="auth-email">{m.login_email()}</Field.FieldLabel>
					<Input
						id="auth-email"
						name="email"
						type="email"
						autocomplete="email"
						placeholder="you@example.com"
						required
						aria-invalid={errorMessage ? true : undefined}
					/>
				</Field.Field>
				<Field.Field data-invalid={errorMessage ? true : undefined}>
					<Field.FieldLabel for="auth-password">{m.login_password()}</Field.FieldLabel>
					<Input
						id="auth-password"
						name="password"
						type="password"
						autocomplete={isRegister ? 'new-password' : 'current-password'}
						minlength={8}
						required
						aria-invalid={errorMessage ? true : undefined}
					/>
					{#if isRegister}
						<Field.FieldDescription>{m.login_password_hint()}</Field.FieldDescription>
					{/if}
				</Field.Field>
				<Button type="submit" size="lg" disabled={submitting} class="mt-2 w-full rounded-lg">
					{#if submitting}<Spinner data-icon="inline-start" />{/if}
					{submitting
						? isRegister
							? m.login_creating()
							: m.login_signing_in()
						: isRegister
							? m.login_sign_up()
							: m.login_sign_in()}
				</Button>
			</Field.FieldGroup>
		</form>

		<Dialog.Footer class="flex-col gap-1 sm:flex-col">
			<p class="text-center text-xs text-muted-foreground">
				{isRegister ? m.login_footer_sign_up() : m.login_footer_sign_in()}
			</p>
			<Button type="button" variant="link" class="h-auto px-2 text-xs" onclick={switchMode}>
				{isRegister ? m.login_switch_sign_in() : m.login_switch_sign_up()}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
