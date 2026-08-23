<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Clock3 from '@lucide/svelte/icons/clock-3';
	import FileText from '@lucide/svelte/icons/file-text';
	import Languages from '@lucide/svelte/icons/languages';
	import LogOut from '@lucide/svelte/icons/log-out';
	import MoonStar from '@lucide/svelte/icons/moon-star';
	import Pencil from '@lucide/svelte/icons/pencil';
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
	import UserRound from '@lucide/svelte/icons/user-round';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { Separator } from '$lib/components/ui/separator';
	import AccessRedemption from '$lib/components/access-redemption.svelte';
	import AvatarEditor from '$lib/components/avatar-editor.svelte';
	import LanguageToggle from '$lib/components/language-toggle.svelte';
	import ThemeToggle from '$lib/components/theme-toggle.svelte';
	import { getAppShellContext } from '../app-shell-context.svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData | null } = $props();
	let browserReady = $state(false);
	let profileName = $derived(data.user?.name ?? '');
	let avatarPreview = $state<string | null>(null);
	let avatarForm = $state<HTMLFormElement>();
	let pendingAvatar: File | null = null;
	let savingAvatar = $state(false);
	let nicknameDialogOpen = $state(false);
	let nicknameDraft = $state('');
	let savingNickname = $state(false);
	let nicknameDraftLength = $derived(Array.from(nicknameDraft.trim()).length);
	const { openAuth } = getAppShellContext();

	onMount(() => {
		browserReady = true;
	});

	const avatarError = $derived(
		form?.action === 'updateAvatar' && 'code' in form
			? form.code === 'INVALID_AVATAR'
				? m.account_avatar_invalid()
				: m.account_profile_error()
			: null
	);
	const nicknameError = $derived(
		form?.action === 'updateNickname' && 'code' in form
			? form.code === 'INVALID_NAME'
				? m.account_name_invalid()
				: m.account_profile_error()
			: null
	);

	function submitAvatar(file: File) {
		pendingAvatar = file;
		avatarForm?.requestSubmit();
	}

	function openNicknameEditor() {
		nicknameDraft = profileName;
		nicknameDialogOpen = true;
	}
	const accessExpiresAt = $derived(
		browserReady && data.access?.accessExpiresAt
			? new Intl.DateTimeFormat(undefined, {
					dateStyle: 'medium',
					timeStyle: 'short'
				}).format(new Date(data.access.accessExpiresAt))
			: ''
	);
</script>

<svelte:head>
	<title>{m.nav_my()} · Folio</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section
	class="flex min-h-screen min-w-0 flex-1 flex-col px-5 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-12 sm:px-8 sm:pt-16 lg:h-screen lg:min-h-0 lg:overflow-y-auto lg:px-12 lg:py-16"
>
	<div class="mx-auto flex w-full max-w-md flex-1 flex-col">
		<!-- User Profile / Guest Sign In -->
		{#if data.user}
			<div
				class="mb-6 flex min-w-0 items-center gap-4 rounded-2xl border border-border/30 bg-card/30 p-4 backdrop-blur-xs"
			>
				<form
					bind:this={avatarForm}
					method="POST"
					action="?/updateAvatar"
					enctype="multipart/form-data"
					class="shrink-0"
					use:enhance={({ formData, cancel }) => {
						if (!pendingAvatar) {
							cancel();
							return;
						}
						formData.set('avatar', pendingAvatar);
						savingAvatar = true;
						return async ({ update }) => {
							savingAvatar = false;
							pendingAvatar = null;
							await update();
							if (avatarPreview) URL.revokeObjectURL(avatarPreview);
							avatarPreview = null;
						};
					}}
				>
					<AvatarEditor
						name={profileName}
						imageUrl={data.user.image ?? null}
						bind:previewUrl={avatarPreview}
						disabled={savingAvatar}
						onapply={submitAvatar}
					/>
				</form>

				<div class="min-w-0 flex-1">
					<div class="flex min-w-0 items-center gap-1">
						<p class="truncate font-serif text-lg text-foreground">{profileName}</p>
						<Button
							type="button"
							variant="ghost"
							size="icon-xs"
							onclick={openNicknameEditor}
							aria-label={m.account_name_edit()}
						>
							<Pencil />
						</Button>
					</div>
					<p class="mt-0.5 truncate text-xs text-muted-foreground">{data.user.email}</p>
					{#if savingAvatar ||
						avatarError ||
						(form?.action === 'updateAvatar' && 'success' in form && form.success)}
						<div class="mt-1 text-xs text-muted-foreground" aria-live="polite">
							{#if savingAvatar}
								{m.account_profile_saving()}
							{:else if avatarError}
								<span class="text-destructive">{avatarError}</span>
							{:else if form?.action === 'updateAvatar' && 'success' in form && form.success}
								{m.account_profile_saved()}
							{/if}
						</div>
					{/if}
				</div>
			</div>

			<Dialog.Root bind:open={nicknameDialogOpen}>
				<Dialog.Content class="sm:max-w-sm" closeLabel={m.dialog_close()}>
					<form
						method="POST"
						action="?/updateNickname"
						use:enhance={() => {
							savingNickname = true;
							return async ({ result, update }) => {
								savingNickname = false;
								await update({ reset: false });
								if (result.type === 'success') nicknameDialogOpen = false;
							};
						}}
						class="flex flex-col gap-6"
					>
						<Dialog.Header>
							<Dialog.Title>{m.account_name_edit()}</Dialog.Title>
							<Dialog.Description>{m.account_name_edit_hint()}</Dialog.Description>
						</Dialog.Header>

						<Field.FieldGroup>
							<Field.Field data-invalid={Boolean(nicknameError)}>
								<Field.FieldLabel for="profile-name">{m.account_name()}</Field.FieldLabel>
								<Input
									id="profile-name"
									name="name"
									bind:value={nicknameDraft}
									minlength={2}
									maxlength={32}
									required
									aria-invalid={Boolean(nicknameError)}
									autocomplete="nickname"
								/>
								{#if nicknameError}<Field.FieldError>{nicknameError}</Field.FieldError>{/if}
							</Field.Field>
						</Field.FieldGroup>

						<Dialog.Footer>
							<Button type="button" variant="outline" onclick={() => (nicknameDialogOpen = false)}>
								{m.account_cancel()}
							</Button>
							<Button
								type="submit"
								disabled={savingNickname || nicknameDraftLength < 2 || nicknameDraftLength > 32}
							>
								{savingNickname ? m.account_profile_saving() : m.account_name_save()}
							</Button>
						</Dialog.Footer>
					</form>
				</Dialog.Content>
			</Dialog.Root>
		{:else}
			<button
				type="button"
				onclick={openAuth}
				class="group mb-6 flex w-full items-center justify-between gap-4 rounded-2xl border border-border/30 bg-card/30 p-4 text-left backdrop-blur-xs transition-colors hover:bg-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
			>
				<div class="flex items-center gap-4 min-w-0">
					<Avatar.Root class="size-11 border border-border/40 bg-secondary/30">
						<Avatar.Fallback class="bg-background text-muted-foreground">
							<UserRound class="size-5" strokeWidth={1.6} />
						</Avatar.Fallback>
					</Avatar.Root>
					<span class="truncate font-sans text-sm font-medium text-foreground">
						{m.account_sign_in()}
					</span>
				</div>
				<ChevronRight
					class="size-4 text-muted-foreground/40 transition-transform duration-200 group-hover:translate-x-0.5"
					strokeWidth={1.6}
				/>
			</button>
		{/if}

		{#if data.access}
			<div class="mb-6 rounded-2xl border border-border/30 bg-card/30 backdrop-blur-xs">
				<div class="flex min-h-14 items-center gap-3 px-5 py-3">
					<Clock3 class="size-4 shrink-0 text-muted-foreground" strokeWidth={1.6} />
					<span class="text-sm font-normal text-foreground">{m.access_period()}</span>
					<span class="ml-auto min-w-36 text-right text-xs tabular-nums text-muted-foreground">
						{#if data.access.active}
							{#if browserReady}{accessExpiresAt}{/if}
						{:else}
							{m.access_expired_short()}
						{/if}
					</span>
				</div>

				<Separator class="bg-border/20" />

				<AccessRedemption authenticated onunauthenticated={openAuth} />
			</div>
		{/if}

		<!-- Preferences (Language & Theme) -->
		<div class="rounded-2xl border border-border/30 bg-card/30 backdrop-blur-xs">
			<div class="flex h-14 items-center justify-between px-5">
				<div class="flex items-center gap-3">
					<Languages class="size-4 text-muted-foreground" strokeWidth={1.6} />
					<span class="text-sm font-normal text-foreground">{m.account_language()}</span>
				</div>
				<LanguageToggle class="ml-auto" />
			</div>

			<Separator class="bg-border/20" />

			<div class="flex h-14 items-center justify-between px-5">
				<div class="flex items-center gap-3">
					<MoonStar class="size-4 text-muted-foreground" strokeWidth={1.6} />
					<span class="text-sm font-normal text-foreground">{m.account_theme()}</span>
				</div>
				<ThemeToggle variant="ghost" class="ml-auto" />
			</div>
		</div>

		<!-- Legal -->
		<div
			class="mt-6 overflow-hidden rounded-2xl border border-border/30 bg-card/30 backdrop-blur-xs"
		>
			<a
				href={resolve(localizeHref('/privacy') as Pathname)}
				target="_blank"
				rel="noopener"
				class="group flex h-14 items-center gap-3 px-5 transition-colors hover:bg-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
			>
				<ShieldCheck class="size-4 text-muted-foreground" strokeWidth={1.6} />
				<span class="text-sm font-normal text-foreground">{m.legal_privacy_policy()}</span>
				<ChevronRight
					class="ml-auto size-4 text-muted-foreground/40 transition-transform duration-200 group-hover:translate-x-0.5"
					strokeWidth={1.6}
				/>
			</a>

			<Separator class="bg-border/20" />

			<a
				href={resolve(localizeHref('/terms') as Pathname)}
				target="_blank"
				rel="noopener"
				class="group flex h-14 items-center gap-3 px-5 transition-colors hover:bg-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
			>
				<FileText class="size-4 text-muted-foreground" strokeWidth={1.6} />
				<span class="text-sm font-normal text-foreground">{m.legal_terms_of_service()}</span>
				<ChevronRight
					class="ml-auto size-4 text-muted-foreground/40 transition-transform duration-200 group-hover:translate-x-0.5"
					strokeWidth={1.6}
				/>
			</a>
		</div>

		<!-- Sign Out (if logged in) -->
		{#if data.user}
			<form method="POST" action="?/signOut" use:enhance class="mt-8">
				<Button
					type="submit"
					variant="ghost"
					class="h-10 w-full rounded-xl text-xs font-normal text-muted-foreground/70 transition-colors hover:bg-destructive/10 hover:text-destructive"
				>
					<LogOut data-icon="inline-start" class="size-3.5" strokeWidth={1.6} />
					{m.account_sign_out()}
				</Button>
			</form>
		{/if}
	</div>
</section>
