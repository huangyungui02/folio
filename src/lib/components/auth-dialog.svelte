<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import { authClient } from '$lib/auth-client';
	import { m } from '$lib/paraglide/messages.js';
	import FolioMark from '$lib/components/folio-mark.svelte';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { Spinner } from '$lib/components/ui/spinner';

	type AuthStep = 'email' | 'code';
	type SubmitAction = 'send' | 'verify' | 'resend';

	let { open = $bindable(false), onsuccess }: { open?: boolean; onsuccess?: () => void } = $props();
	let step = $state<AuthStep>('email');
	let email = $state('');
	let action = $state<SubmitAction>();
	let errorMessage = $state<string>();
	const submitting = $derived(action !== undefined);

	async function sendCode(address: string, submitAction: 'send' | 'resend') {
		action = submitAction;
		errorMessage = undefined;

		try {
			const result = await authClient.emailOtp.sendVerificationOtp({
				email: address,
				type: 'sign-in'
			});

			if (result.error) {
				errorMessage = result.error.message || m.login_error_title();
				return;
			}

			email = address;
			step = 'code';
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : m.login_error_title();
		} finally {
			action = undefined;
		}
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		const data = new FormData(event.currentTarget as HTMLFormElement);

		if (step === 'email') {
			await sendCode(
				String(data.get('email') ?? '')
					.trim()
					.toLowerCase(),
				'send'
			);
			return;
		}

		action = 'verify';
		errorMessage = undefined;

		try {
			const result = await authClient.signIn.emailOtp({
				email,
				otp: String(data.get('code') ?? '').trim()
			});

			if (result.error) {
				errorMessage =
					result.error.code === 'INVALID_OTP' ? m.login_invalid_code() : result.error.message;
				return;
			}

			await invalidateAll();
			open = false;
			step = 'email';
			email = '';
			onsuccess?.();
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : m.login_error_title();
		} finally {
			action = undefined;
		}
	}

	function changeEmail() {
		step = 'email';
		errorMessage = undefined;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		class="rounded-2xl border border-border/30 p-6 shadow-md sm:max-w-[420px]"
		closeLabel={m.dialog_close()}
	>
		<Dialog.Header class="mb-1 gap-2.5 text-left">
			<div class="flex items-center gap-3 pr-8">
				<div
					class="size-9 shrink-0 p-0.5 text-foreground transition-transform duration-500 hover:-rotate-3"
				>
					<FolioMark />
				</div>
				<Dialog.Title class="font-serif text-2xl font-semibold tracking-normal text-foreground/95">
					{step === 'email' ? m.login_heading() : m.login_code_heading()}
				</Dialog.Title>
			</div>
			<Dialog.Description class="text-sm leading-6 text-muted-foreground/85">
				{step === 'email' ? m.login_copy() : m.login_code_copy()}
			</Dialog.Description>
		</Dialog.Header>

		{#if step === 'code'}
			<p class="-mt-1 truncate text-sm font-medium text-foreground/80" title={email}>{email}</p>
		{/if}

		{#if errorMessage}
			<Alert.Root
				variant="destructive"
				class="rounded-xl border-destructive/20 bg-destructive/5 py-3"
			>
				<CircleX />
				<Alert.Title class="text-sm font-semibold">{m.login_error_title()}</Alert.Title>
				<Alert.Description class="text-xs text-destructive/90">{errorMessage}</Alert.Description>
			</Alert.Root>
		{/if}

		<form onsubmit={handleSubmit}>
			<div class="flex flex-col gap-4">
				{#if step === 'email'}
					<div class="flex flex-col gap-1.5" data-invalid={errorMessage ? true : undefined}>
						<Field.FieldLabel
							for="auth-email"
							class="text-xs font-semibold tracking-wide text-foreground/80"
						>
							{m.login_email()}
						</Field.FieldLabel>
						<Input
							id="auth-email"
							name="email"
							type="email"
							autocomplete="email"
							placeholder="you@example.com"
							bind:value={email}
							required
							aria-invalid={errorMessage ? true : undefined}
							class="h-10 rounded-xl border-border/50 bg-secondary/20 px-3.5 shadow-none transition-all duration-300 hover:border-border/80 focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/10"
						/>
					</div>
				{:else}
					<div class="flex flex-col gap-1.5" data-invalid={errorMessage ? true : undefined}>
						<Field.FieldLabel
							for="auth-code"
							class="text-xs font-semibold tracking-wide text-foreground/80"
						>
							{m.login_code()}
						</Field.FieldLabel>
						<Input
							id="auth-code"
							name="code"
							type="text"
							inputmode="numeric"
							autocomplete="one-time-code"
							pattern={'[0-9]{6}'}
							minlength={6}
							maxlength={6}
							placeholder="000000"
							required
							autofocus
							aria-invalid={errorMessage ? true : undefined}
							class="h-12 rounded-xl border-border/50 bg-secondary/20 px-3.5 text-center font-mono text-lg tracking-[0.3em] shadow-none transition-all duration-300 hover:border-border/80 focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/10"
						/>
						<span class="mt-0.5 text-xs text-muted-foreground/75">{m.login_code_hint()}</span>
					</div>
				{/if}

				<Button
					type="submit"
					size="lg"
					disabled={submitting}
					class="mt-2 h-11 w-full rounded-xl bg-primary font-medium text-primary-foreground shadow-sm transition-all duration-300 hover:bg-primary/95 active:scale-[0.985]"
				>
					{#if action === 'send' || action === 'verify'}<Spinner class="mr-2" />{/if}
					{step === 'email'
						? action === 'send'
							? m.login_sending_code()
							: m.login_send_code()
						: action === 'verify'
							? m.login_verifying()
							: m.login_verify()}
				</Button>
			</div>
		</form>

		{#if step === 'code'}
			<Dialog.Footer class="mt-2 flex-row justify-center gap-4 border-t border-border/10 pt-3">
				<Button
					type="button"
					variant="ghost"
					disabled={submitting}
					class="h-auto cursor-pointer border-none px-0 text-xs font-normal text-muted-foreground/80 shadow-none transition-all duration-200 hover:bg-transparent hover:text-foreground hover:underline"
					onclick={() => sendCode(email, 'resend')}
				>
					{#if action === 'resend'}<Spinner class="mr-1.5" />{/if}
					{action === 'resend' ? m.login_resending() : m.login_resend()}
				</Button>
				<Button
					type="button"
					variant="ghost"
					disabled={submitting}
					class="h-auto cursor-pointer border-none px-0 text-xs font-normal text-muted-foreground/80 shadow-none transition-all duration-200 hover:bg-transparent hover:text-foreground hover:underline"
					onclick={changeEmail}
				>
					{m.login_change_email()}
				</Button>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>
