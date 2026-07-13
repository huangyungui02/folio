<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import Feather from '@lucide/svelte/icons/feather';
	import { m } from '$lib/paraglide/messages.js';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { Spinner } from '$lib/components/ui/spinner';
	import LanguageToggle from '$lib/components/language-toggle.svelte';
	import ThemeToggle from '$lib/components/theme-toggle.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let submitting = $state(false);
	const isRegister = $derived(data.mode === 'register');

	function handleSubmit() {
		submitting = true;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			submitting = false;
		};
	}
</script>

<svelte:head
	><title>{isRegister ? m.login_sign_up() : m.login_sign_in()} · Folio</title><meta
		name="description"
		content={isRegister ? m.login_create_copy() : m.login_welcome_copy()}
	/></svelte:head
>

<main
	class="grid min-h-screen grid-cols-1 overflow-hidden bg-background text-foreground lg:grid-cols-12"
>
	<section
		class="relative z-10 col-span-1 flex flex-col justify-between border-border/40 bg-background p-6 sm:p-10 md:p-12 lg:col-span-5 lg:border-r lg:p-16"
	>
		<header class="flex h-12 items-center justify-between">
			<Button
				variant="ghost"
				href={resolve('/')}
				class="rounded-full px-4 transition-colors hover:bg-muted/60"
				><ArrowLeft data-icon="inline-start" />{m.login_back()}</Button
			>
			<div class="flex items-center gap-1"><LanguageToggle /><ThemeToggle /></div>
		</header>
		<div class="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8 sm:py-12">
			<div class="animate-fade-in mb-8 flex flex-col items-start">
				<div
					class="mb-4 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary"
				>
					<Feather />
				</div>
				<h1 class="folio-serif text-3xl font-medium tracking-tight">
					{isRegister ? m.login_create_heading() : m.login_welcome()}
				</h1>
				<p class="mt-2 text-sm leading-relaxed text-muted-foreground">
					{isRegister ? m.login_create_copy() : m.login_welcome_copy()}
				</p>
			</div>
			<div class="mb-6 grid grid-cols-2 rounded-lg border border-border/30 bg-muted/50 p-1">
				<Button
					href={resolve('/login')}
					variant="ghost"
					class={[
						'h-9 rounded-md text-xs transition-all sm:text-sm',
						!isRegister
							? 'border border-border/40 bg-background font-medium text-foreground shadow-xs hover:bg-background'
							: 'text-muted-foreground hover:bg-transparent hover:text-foreground'
					]}
					aria-current={!isRegister ? 'page' : undefined}>{m.login_sign_in()}</Button
				><Button
					href={resolve('/login?mode=register')}
					variant="ghost"
					class={[
						'h-9 rounded-md text-xs transition-all sm:text-sm',
						isRegister
							? 'border border-border/40 bg-background font-medium text-foreground shadow-xs hover:bg-background'
							: 'text-muted-foreground hover:bg-transparent hover:text-foreground'
					]}
					aria-current={isRegister ? 'page' : undefined}>{m.login_sign_up()}</Button
				>
			</div>
			{#if form?.message}<Alert.Root
					variant="destructive"
					class="mb-5 rounded-xl border-destructive/20 bg-destructive/5"
					><CircleX /><Alert.Title class="text-sm font-medium">{m.login_error_title()}</Alert.Title
					><Alert.Description class="text-xs text-destructive/90">{form.message}</Alert.Description
					></Alert.Root
				>{/if}
			<form method="POST" action={isRegister ? '?/signUp' : '?/signIn'} use:enhance={handleSubmit}>
				<input type="hidden" name="redirectTo" value={data.redirectTo} />
				<Field.FieldGroup>
					{#if isRegister}<Field.Field
							><Field.FieldLabel for="name">{m.login_name()}</Field.FieldLabel><Input
								id="name"
								name="name"
								autocomplete="name"
								required
							/></Field.Field
						>{/if}
					<Field.Field data-invalid={form?.message ? true : undefined}
						><Field.FieldLabel for="email">{m.login_email()}</Field.FieldLabel><Input
							id="email"
							name="email"
							type="email"
							autocomplete="email"
							placeholder="you@example.com"
							required
							aria-invalid={form?.message ? true : undefined}
						/></Field.Field
					>
					<Field.Field data-invalid={form?.message ? true : undefined}
						><Field.FieldLabel for="password">{m.login_password()}</Field.FieldLabel><Input
							id="password"
							name="password"
							type="password"
							autocomplete={isRegister ? 'new-password' : 'current-password'}
							minlength={6}
							required
							aria-invalid={form?.message ? true : undefined}
						/>{#if isRegister}<Field.FieldDescription
								>{m.login_password_hint()}</Field.FieldDescription
							>{/if}</Field.Field
					>
					<Button type="submit" size="lg" disabled={submitting} class="mt-3 w-full rounded-lg"
						>{#if submitting}<Spinner data-icon="inline-start" />{/if}{submitting
							? isRegister
								? m.login_creating()
								: m.login_signing_in()
							: isRegister
								? m.login_sign_up()
								: m.login_sign_in()}</Button
					>
				</Field.FieldGroup>
			</form>
		</div>
		<footer class="text-center text-[11px] leading-5 text-muted-foreground/60">
			{isRegister ? m.login_footer_sign_up() : m.login_footer_sign_in()}
		</footer>
	</section>
	<section class="login-art hidden lg:col-span-7 lg:flex lg:flex-col lg:justify-end lg:p-16">
		<div
			class="relative z-10 max-w-xl rounded-2xl border border-white/10 bg-black/20 p-8 text-white shadow-2xl backdrop-blur-md"
		>
			<p class="folio-serif text-2xl font-light leading-loose tracking-wide text-zinc-100">
				{isRegister ? m.login_quote_sign_up() : m.login_quote_sign_in()}
			</p>
			<p class="mt-4 text-right font-serif text-sm italic text-zinc-300/80">— Folio</p>
		</div>
	</section>
</main>

<style>
	.folio-serif {
		font-family: var(--font-serif), Georgia, 'Times New Roman', serif;
	}
	.login-art {
		background:
			radial-gradient(circle at 68% 20%, rgb(255 248 227 / 86%), transparent 26%),
			linear-gradient(
				135deg,
				rgb(79 86 85 / 90%),
				rgb(186 176 154 / 76%) 46%,
				rgb(244 234 214 / 92%)
			);
	}
	.login-art::before {
		position: absolute;
		right: 10%;
		top: 8%;
		width: 38%;
		height: 76%;
		border: 1px solid rgb(255 255 255 / 28%);
		content: '';
		transform: skew(-8deg);
	}
	.animate-fade-in {
		animation: fadeIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) both;
	}
	@keyframes fadeIn {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
</style>
