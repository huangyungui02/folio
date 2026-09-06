<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import FilePenLine from '@lucide/svelte/icons/file-pen-line';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Eye from '@lucide/svelte/icons/eye';
	import EyeOff from '@lucide/svelte/icons/eye-off';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import X from '@lucide/svelte/icons/x';
	import { toast } from 'svelte-sonner';
	import type { SubmitFunction } from '@sveltejs/kit';
	import BackButton from '$lib/components/back-button.svelte';
	import FolioPageHeader from '$lib/components/folio-page-header.svelte';
	import FolioSubmissionFields from '$lib/components/folio-submission-fields.svelte';
	import FolioSubmissionForm from '../folio-submission-form.svelte';
	import * as Alert from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import { localizeHref } from '$lib/paraglide/runtime';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let deleteDialogOpen = $state(false);
	const submissionsHref = resolve(localizeHref('/submissions') as Pathname);

	const statusLabel = {
		draft: m.submission_draft,
		submitted: m.submission_submitted,
		approved: m.submission_approved,
		rejected: m.submission_rejected
	} as const;

	const currentTranslation = $derived(
		data.submission.translations[data.submission.primaryLocale] ??
			Object.values(data.submission.translations)[0]
	);

	const actionWithToast: SubmitFunction = () => {
		return async ({ result, update }) => {
			if (result.type === 'success') {
				toast.success(result.data?.message ?? m.submission_success());
			} else if (result.type === 'failure') {
				toast.error(result.data?.message ?? m.submission_failure());
			}
			await update({ reset: false });
		};
	};
</script>

<svelte:head>
	<title>{currentTranslation?.title ?? m.nav_submissions()} · Folio</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<main class="h-svh overflow-y-auto overscroll-contain pt-28 pb-28 lg:pb-12">
	<FolioPageHeader>
		<div class="flex min-w-0 items-center gap-4">
			<BackButton
				fallbackHref={submissionsHref}
				variant="glass"
				size="icon"
				class="rounded-full"
				aria-label={m.submission_back()}
			/>
			<h1 class="truncate font-serif text-lg font-normal tracking-widest text-foreground/90">
				{currentTranslation?.title || m.submission_untitled()}
			</h1>
		</div>
	</FolioPageHeader>

	<div class="mx-auto w-full max-w-4xl px-5 sm:px-8 lg:px-12">
		<div class="mb-5 flex min-h-10 flex-wrap items-center justify-between gap-3 px-1">
			<div class="flex flex-wrap items-center gap-2">
				<Badge variant="secondary">{statusLabel[data.submission.status]()}</Badge>
				{#if data.submission.folio}
					<Badge variant="outline">
						{data.submission.folio.isPublic ? m.submission_published() : m.submission_unpublished()}
					</Badge>
				{/if}
			</div>
			<div class="flex flex-wrap items-center justify-end gap-2">
				{#if data.submission.folio}
					<Button
						href={resolve(localizeHref(`/folio/${data.submission.id}`) as Pathname)}
						variant="ghost"
						size="sm"
						class="rounded-full"
					>
						<ArrowUpRight data-icon="inline-start" />{m.submission_view_folio()}
					</Button>
					<form method="POST" action="?/publication" use:enhance={actionWithToast}>
						<input
							name="public"
							type="hidden"
							value={data.submission.folio?.isPublic ? 'false' : 'true'}
						/>
						<Button type="submit" variant="outline" size="sm" class="rounded-full">
							{#if data.submission.folio.isPublic}
								<EyeOff data-icon="inline-start" />
							{:else}
								<Eye data-icon="inline-start" />
							{/if}
							{data.submission.folio?.isPublic ? m.submission_unpublish() : m.submission_publish()}
						</Button>
					</form>
				{/if}
				{#if data.submission.status !== 'draft'}
					<form method="POST" action="?/edit" use:enhance={actionWithToast}>
						<Button type="submit" variant="outline" size="sm" class="rounded-full"
							><FilePenLine data-icon="inline-start" />{m.submission_edit()}</Button
						>
					</form>
				{/if}
				<Button
					variant="destructive"
					size="sm"
					class="rounded-full"
					onclick={() => (deleteDialogOpen = true)}
					aria-label={m.submission_delete_label()}
				>
					<Trash2 data-icon="inline-start" />{m.submission_delete()}
				</Button>
			</div>
		</div>
		{#if data.submission.folio}
			<p class="mb-5 px-1 text-sm text-muted-foreground">{m.submission_publication_hint()}</p>
		{/if}

		<Dialog.Root bind:open={deleteDialogOpen}>
			<Dialog.Content class="sm:max-w-sm" closeLabel={m.dialog_close()}>
				<Dialog.Header>
					<Dialog.Title>{m.submission_delete_title()}</Dialog.Title>
					<Dialog.Description>
						{#if data.submission.folio}
							{m.submission_delete_folio_hint()}
						{:else}
							{m.submission_delete_draft_hint()}
						{/if}
					</Dialog.Description>
				</Dialog.Header>
				<Dialog.Footer>
					<Button type="button" variant="outline" onclick={() => (deleteDialogOpen = false)}>
						<X data-icon="inline-start" />{m.account_cancel()}
					</Button>
					<form method="POST" action="?/delete">
						<Button type="submit" variant="destructive"
							><Trash2 data-icon="inline-start" />{m.submission_confirm_delete()}</Button
						>
					</form>
				</Dialog.Footer>
			</Dialog.Content>
		</Dialog.Root>

		{#if data.submission.status === 'draft'}
			<FolioSubmissionForm submission={data.submission} />
		{:else}
			<div class="rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7">
				<FolioSubmissionFields submission={data.submission} editable={false} />
			</div>
		{/if}

		{#if data.submission.reviewMessage}
			<Alert.Root
				class="mt-8"
				variant={data.submission.status === 'rejected' ? 'destructive' : 'default'}
			>
				<Alert.Title>{m.submission_review_message()}</Alert.Title>
				<Alert.Description>{data.submission.reviewMessage}</Alert.Description>
			</Alert.Root>
		{/if}
	</div>
</main>
