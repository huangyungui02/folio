<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import type { SubmitFunction } from '@sveltejs/kit';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Clock from '@lucide/svelte/icons/clock';
	import FileText from '@lucide/svelte/icons/file-text';
	import Languages from '@lucide/svelte/icons/languages';
	import LogOut from '@lucide/svelte/icons/log-out';
	import MoonStar from '@lucide/svelte/icons/moon-star';
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
	import TicketCheck from '@lucide/svelte/icons/ticket-check';
	import UserRound from '@lucide/svelte/icons/user-round';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { Separator } from '$lib/components/ui/separator';
	import { Spinner } from '$lib/components/ui/spinner';
	import AuthDialog from '$lib/components/auth-dialog.svelte';
	import FolioSidebar from '$lib/components/folio-sidebar.svelte';
	import LanguageToggle from '$lib/components/language-toggle.svelte';
	import MobileBottomNav from '$lib/components/mobile-bottom-nav.svelte';
	import ThemeToggle from '$lib/components/theme-toggle.svelte';
	import { toast } from 'svelte-sonner';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let authOpen = $state(false);
	let redeeming = $state(false);

	const accountInitial = $derived((data.user?.email?.[0] ?? 'F').toUpperCase());
	const accessExpiresAt = $derived(
		data.access?.accessExpiresAt
			? new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeStyle: 'short' }).format(
					new Date(data.access.accessExpiresAt)
				)
			: ''
	);

	const redeemCode: SubmitFunction = () => {
		redeeming = true;
		return async ({ result, update }) => {
			redeeming = false;
			if (result.type === 'success') {
				await update({ reset: true, invalidateAll: true });
				toast.success(m.access_redeem_success());
				return;
			}
			if (result.type === 'failure') {
				const message =
					result.data?.code === 'CODE_ALREADY_REDEEMED'
						? m.access_code_used()
						: result.data?.code === 'INVALID_CODE'
							? m.access_code_invalid()
							: m.access_redeem_error();
				toast.error(message);
			}
		};
	};

	function formatRedemptionCode(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const compact = input.value
			.toUpperCase()
			.replace(/[^0-9A-Z]/g, '')
			.slice(0, 20);
		input.value = compact.match(/.{1,5}/g)?.join('-') ?? compact;
	}
</script>

<svelte:head>
	<title>{m.nav_my()} · Folio</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<main class="min-h-screen bg-background text-foreground lg:h-screen lg:overflow-hidden">
	<div class="mx-auto flex min-h-screen w-full max-w-[1720px] lg:h-screen">
		<FolioSidebar user={data.user} active="account" onunauthenticated={() => (authOpen = true)} />

		<section
			class="flex min-h-screen min-w-0 flex-1 flex-col px-5 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-12 sm:px-8 sm:pt-16 lg:h-screen lg:min-h-0 lg:overflow-y-auto lg:px-12 lg:py-16"
		>
			<div class="mx-auto flex w-full max-w-md flex-1 flex-col">
				<!-- User Profile / Guest Sign In -->
				{#if data.user}
					<div
						class="mb-6 flex items-center gap-4 rounded-2xl border border-border/30 bg-card/30 p-4 backdrop-blur-xs"
					>
						<Avatar.Root class="size-11 border border-border/40 bg-secondary/30">
							<Avatar.Fallback class="bg-background font-serif text-sm font-medium text-foreground">
								{accountInitial}
							</Avatar.Fallback>
						</Avatar.Root>
						<div class="min-w-0 flex-1">
							<p class="truncate font-sans text-sm font-medium text-foreground">
								{data.user.email}
							</p>
						</div>
					</div>
				{:else}
					<button
						type="button"
						onclick={() => (authOpen = true)}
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

				{#if data.user && data.access}
					<Card.Root class="mb-6">
						<Card.Header>
							<Card.Title class="flex items-center gap-2 font-serif">
								<Clock />
								{m.access_title()}
							</Card.Title>
							<Card.Description>
								{data.access.active ? m.access_active_until() : m.access_expired()}
								<span class="mt-1 block text-foreground">{accessExpiresAt}</span>
							</Card.Description>
						</Card.Header>
						<Card.Content>
							<form method="POST" action="?/redeemCode" use:enhance={redeemCode}>
								<Field.FieldGroup>
									<Field.Field>
										<Field.FieldLabel for="redemption-code">
											{m.access_code_label()}
										</Field.FieldLabel>
										<Input
											id="redemption-code"
											name="code"
											autocomplete="off"
											autocapitalize="characters"
											spellcheck={false}
											placeholder={m.access_code_placeholder()}
											maxlength={64}
											oninput={formatRedemptionCode}
											required
										/>
										<Field.FieldDescription>{m.access_code_hint()}</Field.FieldDescription>
									</Field.Field>
									<Field.Field orientation="horizontal">
										<Button type="submit" disabled={redeeming}>
											{#if redeeming}
												<Spinner data-icon="inline-start" />
											{:else}
												<TicketCheck data-icon="inline-start" />
											{/if}
											{redeeming ? m.access_redeeming() : m.access_redeem()}
										</Button>
									</Field.Field>
								</Field.FieldGroup>
							</form>
						</Card.Content>
					</Card.Root>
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
	</div>
</main>

<MobileBottomNav user={data.user} active="account" onunauthenticated={() => (authOpen = true)} />

{#if !data.user}
	<AuthDialog bind:open={authOpen} />
{/if}
