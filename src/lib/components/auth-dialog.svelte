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

	type AuthMode = 'signIn' | 'signUp';

	let { open = $bindable(false), onsuccess }: { open?: boolean; onsuccess?: () => void } = $props();
	let mode = $state<AuthMode>('signIn');
	let submitting = $state(false);
	let errorMessage = $state<string | undefined>();
	const isRegister = $derived(mode === 'signUp');

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		submitting = true;
		errorMessage = undefined;
		const data = new FormData(event.currentTarget as HTMLFormElement);
		const email = String(data.get('email') ?? '').trim();
		const password = String(data.get('password') ?? '');

		try {
			const result = isRegister
				? await authClient.signUp.email({
						name: String(data.get('name') ?? '').trim(),
						email,
						password
					})
				: await authClient.signIn.email({ email, password });

			if (result.error) {
				errorMessage = result.error.message || m.login_error_title();
				return;
			}

			await invalidateAll();
			open = false;
			onsuccess?.();
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : m.login_error_title();
		} finally {
			submitting = false;
		}
	}

	function switchMode() {
		mode = isRegister ? 'signIn' : 'signUp';
		errorMessage = undefined;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		class="sm:max-w-[420px] rounded-2xl border border-border/30 shadow-md p-6"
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
					{isRegister ? m.login_create_heading() : m.login_welcome()}
				</Dialog.Title>
			</div>
			<Dialog.Description class="text-sm leading-6 text-muted-foreground/85">
				{isRegister ? m.login_create_copy() : m.login_welcome_copy()}
			</Dialog.Description>
		</Dialog.Header>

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
				{#if isRegister}
					<div class="flex flex-col gap-1.5">
						<Field.FieldLabel
							for="auth-name"
							class="text-xs font-semibold text-foreground/80 tracking-wide"
							>{m.login_name()}</Field.FieldLabel
						>
						<Input
							id="auth-name"
							name="name"
							autocomplete="name"
							required
							class="h-10 rounded-xl bg-secondary/20 border-border/50 hover:border-border/80 transition-all duration-300 px-3.5 focus-visible:ring-2 focus-visible:ring-primary/10 focus-visible:border-primary/50 shadow-none"
						/>
					</div>
				{/if}
				<div class="flex flex-col gap-1.5" data-invalid={errorMessage ? true : undefined}>
					<Field.FieldLabel
						for="auth-email"
						class="text-xs font-semibold text-foreground/80 tracking-wide"
						>{m.login_email()}</Field.FieldLabel
					>
					<Input
						id="auth-email"
						name="email"
						type="email"
						autocomplete="email"
						placeholder="you@example.com"
						required
						aria-invalid={errorMessage ? true : undefined}
						class="h-10 rounded-xl bg-secondary/20 border-border/50 hover:border-border/80 transition-all duration-300 px-3.5 focus-visible:ring-2 focus-visible:ring-primary/10 focus-visible:border-primary/50 shadow-none"
					/>
				</div>
				<div class="flex flex-col gap-1.5" data-invalid={errorMessage ? true : undefined}>
					<Field.FieldLabel
						for="auth-password"
						class="text-xs font-semibold text-foreground/80 tracking-wide"
						>{m.login_password()}</Field.FieldLabel
					>
					<Input
						id="auth-password"
						name="password"
						type="password"
						autocomplete={isRegister ? 'new-password' : 'current-password'}
						minlength={8}
						required
						aria-invalid={errorMessage ? true : undefined}
						class="h-10 rounded-xl bg-secondary/20 border-border/50 hover:border-border/80 transition-all duration-300 px-3.5 focus-visible:ring-2 focus-visible:ring-primary/10 focus-visible:border-primary/50 shadow-none"
					/>
					{#if isRegister}
						<span class="text-xs text-muted-foreground/75 mt-0.5">{m.login_password_hint()}</span>
					{/if}
				</div>
				<Button
					type="submit"
					size="lg"
					disabled={submitting}
					class="mt-2 h-11 w-full rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/95 transition-all duration-300 shadow-sm active:scale-[0.985]"
				>
					{#if submitting}<Spinner class="mr-2" />{/if}
					{submitting
						? isRegister
							? m.login_creating()
							: m.login_signing_in()
						: isRegister
							? m.login_sign_up()
							: m.login_sign_in()}
				</Button>
			</div>
		</form>

		<Dialog.Footer class="flex justify-center pt-3 border-t border-border/10 mt-2 sm:flex-row">
			<Button
				type="button"
				variant="ghost"
				class="text-xs text-muted-foreground/80 hover:text-foreground hover:bg-transparent hover:underline transition-all duration-200 px-0 h-auto font-normal shadow-none border-none cursor-pointer"
				onclick={switchMode}
			>
				{isRegister ? m.login_switch_sign_in() : m.login_switch_sign_up()}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
