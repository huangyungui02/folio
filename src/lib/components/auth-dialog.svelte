<script lang="ts">
	import { onDestroy } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import { authClient } from '$lib/auth-client';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import FolioMark from '$lib/components/folio-mark.svelte';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { Spinner } from '$lib/components/ui/spinner';

	type AuthStep = 'email' | 'code';
	type SubmitAction = 'google' | 'send' | 'verify' | 'resend';

	let { open = $bindable(false), onsuccess }: { open?: boolean; onsuccess?: () => void } = $props();
	let step = $state<AuthStep>('email');
	let email = $state('');
	let action = $state<SubmitAction>();
	let errorMessage = $state<string>();
	const submitting = $derived(action !== undefined);

	let countdown = $state(0);
	let timer: ReturnType<typeof setInterval> | undefined;

	function startCountdown() {
		countdown = 60;
		if (timer) clearInterval(timer);
		timer = setInterval(() => {
			if (countdown > 0) {
				countdown -= 1;
			} else {
				if (timer) {
					clearInterval(timer);
					timer = undefined;
				}
			}
		}, 1000);
	}

	$effect(() => {
		if (!open) {
			countdown = 0;
			if (timer) {
				clearInterval(timer);
				timer = undefined;
			}
		}
	});

	onDestroy(() => {
		if (timer) clearInterval(timer);
	});

	async function signInWithGoogle() {
		action = 'google';
		errorMessage = undefined;

		try {
			const result = await authClient.signIn.social({
				provider: 'google',
				callbackURL: window.location.href
			});

			if (result.error) {
				errorMessage = result.error.message || m.login_error_title();
			}
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : m.login_error_title();
		} finally {
			action = undefined;
		}
	}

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
			startCountdown();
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
		countdown = 0;
		if (timer) {
			clearInterval(timer);
			timer = undefined;
		}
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

		{#if step === 'email'}
			<div class="flex flex-col gap-4">
				<form onsubmit={handleSubmit}>
					<div class="flex flex-col gap-4">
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

						<Button
							type="submit"
							size="lg"
							disabled={submitting}
							class="h-11 w-full rounded-xl bg-primary font-medium text-primary-foreground shadow-sm transition-all duration-300 hover:bg-primary/95 active:scale-[0.985]"
						>
							{#if action === 'send'}<Spinner class="mr-2" />{/if}
							{action === 'send' ? m.login_sending_code() : m.login_send_code()}
						</Button>
					</div>
				</form>

				<div class="flex items-center gap-3 py-1" aria-hidden="true">
					<div class="h-px flex-1 bg-border/35"></div>
					<span class="text-xs font-medium text-muted-foreground/60">{m.login_or()}</span>
					<div class="h-px flex-1 bg-border/35"></div>
				</div>

				<Button
					type="button"
					variant="outline"
					size="lg"
					disabled={submitting}
					class="h-11 w-full rounded-xl border-border/50 bg-background font-medium shadow-none transition-all duration-300 hover:border-border hover:bg-secondary/40 active:scale-[0.985]"
					onclick={signInWithGoogle}
				>
					{#if action === 'google'}
						<Spinner class="mr-2" />
					{:else}
						<svg class="mr-2 size-4" viewBox="0 0 24 24" aria-hidden="true">
							<path
								fill="#4285F4"
								d="M21.6 12.23c0-.71-.06-1.4-.18-2.07H12v3.91h5.38a4.6 4.6 0 0 1-2 3.02v2.54h3.24c1.9-1.75 2.98-4.33 2.98-7.4"
							/>
							<path
								fill="#34A853"
								d="M12 22c2.7 0 4.98-.9 6.63-2.43l-3.24-2.53c-.9.6-2.05.96-3.39.96-2.61 0-4.82-1.76-5.61-4.13H3.04v2.61A10 10 0 0 0 12 22"
							/>
							<path
								fill="#FBBC05"
								d="M6.39 13.87A6 6 0 0 1 6.07 12c0-.65.11-1.28.32-1.87V7.52H3.04A10 10 0 0 0 2 12c0 1.61.39 3.14 1.04 4.48z"
							/>
							<path
								fill="#EA4335"
								d="M12 6c1.47 0 2.79.5 3.82 1.5l2.88-2.87A9.65 9.65 0 0 0 12 2a10 10 0 0 0-8.96 5.52l3.35 2.61C7.18 7.76 9.39 6 12 6"
							/>
						</svg>
					{/if}
					{m.login_google()}
				</Button>
			</div>
		{:else}
			<form onsubmit={handleSubmit}>
				<div class="flex flex-col gap-4">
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

					<Button
						type="submit"
						size="lg"
						disabled={submitting}
						class="mt-2 h-11 w-full rounded-xl bg-primary font-medium text-primary-foreground shadow-sm transition-all duration-300 hover:bg-primary/95 active:scale-[0.985]"
					>
						{#if action === 'verify'}<Spinner class="mr-2" />{/if}
						{action === 'verify' ? m.login_verifying() : m.login_verify()}
					</Button>
				</div>
			</form>
		{/if}

		{#if step === 'code'}
			<Dialog.Footer class="mt-2 flex-row justify-center gap-4 border-t border-border/10 pt-3">
				<Button
					type="button"
					variant="ghost"
					disabled={submitting || countdown > 0}
					class="h-auto cursor-pointer border-none px-0 text-xs font-normal text-muted-foreground/80 shadow-none transition-all duration-200 hover:bg-transparent hover:text-foreground hover:underline disabled:opacity-50 disabled:hover:no-underline disabled:cursor-not-allowed"
					onclick={() => sendCode(email, 'resend')}
				>
					{#if action === 'resend'}<Spinner class="mr-1.5" />{/if}
					{#if countdown > 0}
						{m.login_resend()} ({countdown}s)
					{:else}
						{action === 'resend' ? m.login_resending() : m.login_resend()}
					{/if}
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

		<p
			class="flex flex-wrap justify-center border-t border-border/10 pt-3 text-center text-[11px] leading-5 text-muted-foreground/65"
		>
			<span>{m.login_legal_before_terms()}</span>
			<a
				href={resolve(localizeHref('/terms') as Pathname)}
				target="_blank"
				rel="noopener"
				class="underline decoration-border underline-offset-2 transition-colors hover:text-foreground"
			>
				{m.legal_terms_of_service()}
			</a>
			<span>{m.login_legal_between()}</span>
			<a
				href={resolve(localizeHref('/privacy') as Pathname)}
				target="_blank"
				rel="noopener"
				class="underline decoration-border underline-offset-2 transition-colors hover:text-foreground"
			>
				{m.legal_privacy_policy()}
			</a>
			<span>{m.login_legal_after_privacy()}</span>
		</p>
	</Dialog.Content>
</Dialog.Root>
