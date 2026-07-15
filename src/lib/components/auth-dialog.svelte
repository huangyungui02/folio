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
	<Dialog.Content class="sm:max-w-[420px] rounded-2xl border border-border/30 shadow-md p-6" closeLabel={m.dialog_close()}>
		<Dialog.Header class="items-start text-left gap-2 mb-2">
			<div
				class="flex size-11 items-center justify-center rounded-xl bg-primary/5 border border-primary/10 text-primary shadow-xs transition-transform duration-500 hover:rotate-12"
			>
				<Feather class="size-5" strokeWidth={1.8} />
			</div>
			<div class="flex flex-col gap-1">
				<Dialog.Title class="font-serif text-2xl font-semibold tracking-normal text-foreground/95">
					{isRegister ? m.login_create_heading() : m.login_welcome()}
				</Dialog.Title>
				<Dialog.Description class="leading-relaxed text-muted-foreground/85 text-[13.5px]">
					{isRegister ? m.login_create_copy() : m.login_welcome_copy()}
				</Dialog.Description>
			</div>
		</Dialog.Header>

		{#if errorMessage}
			<Alert.Root variant="destructive" class="rounded-xl border-destructive/20 bg-destructive/5 py-3">
				<CircleX />
				<Alert.Title class="text-sm font-semibold">{m.login_error_title()}</Alert.Title>
				<Alert.Description class="text-xs text-destructive/90">{errorMessage}</Alert.Description>
			</Alert.Root>
		{/if}

		<form method="POST" action={isRegister ? '?/signUp' : '?/signIn'} use:enhance={handleSubmit}>
			<input type="hidden" name="redirectTo" value={redirectTo} />
			<div class="flex flex-col gap-4">
				{#if isRegister}
					<div class="flex flex-col gap-1.5">
						<Field.FieldLabel for="auth-name" class="text-xs font-semibold text-foreground/80 tracking-wide">{m.login_name()}</Field.FieldLabel>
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
					<Field.FieldLabel for="auth-email" class="text-xs font-semibold text-foreground/80 tracking-wide">{m.login_email()}</Field.FieldLabel>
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
					<Field.FieldLabel for="auth-password" class="text-xs font-semibold text-foreground/80 tracking-wide">{m.login_password()}</Field.FieldLabel>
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
