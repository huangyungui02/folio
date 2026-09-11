<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import FilePenLine from '@lucide/svelte/icons/file-pen-line';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import Clock from '@lucide/svelte/icons/clock';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import MessageSquare from '@lucide/svelte/icons/message-square';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import { Spinner } from '$lib/components/ui/spinner';
	import EyeOff from '@lucide/svelte/icons/eye-off';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import X from '@lucide/svelte/icons/x';
	import Play from '@lucide/svelte/icons/play';
	import { toast } from 'svelte-sonner';
	import { onMount } from 'svelte';
	import type { SubmitFunction } from '@sveltejs/kit';
	import BackButton from '$lib/components/back-button.svelte';
	import FolioPageHeader from '$lib/components/folio-page-header.svelte';
	import FolioSubmissionFields from '$lib/components/folio-submission-fields.svelte';
	import FolioSubmissionForm from '../folio-submission-form.svelte';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import { localizeHref } from '$lib/paraglide/runtime';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let deleteDialogOpen = $state(false);
	let unpublishDialogOpen = $state(false);
	let actionPending = $state(false);
	let formPending = $state(false);
	let submissionForm = $state<{ prepareReview(event: MouseEvent): void } | null>(null);
	const submissionsHref = resolve(localizeHref('/submissions') as Pathname);
	const testHref = $derived(
		resolve(localizeHref(`/submissions/${data.submission.id}/test`) as Pathname)
	);

	onMount(() => {
		if (data.testIncomplete) toast.error(m.submission_test_incomplete());
		if (data.submitFailed) toast.error(m.submission_retry());
	});

	const currentTranslation = $derived(
		data.submission.translations[data.submission.primaryLocale] ??
			Object.values(data.submission.translations)[0]
	);

	const actionWithToast: SubmitFunction = () => {
		actionPending = true;
		return async ({ result, update }) => {
			if (result.type === 'success') {
				toast.success(result.data?.message ?? m.submission_success());
			} else if (result.type === 'failure') {
				toast.error(result.data?.message ?? m.submission_failure());
			}
			await update({ reset: false });
			actionPending = false;
			if (result.type === 'success') unpublishDialogOpen = false;
		};
	};
</script>

<svelte:head>
	<title>{currentTranslation?.title ?? m.nav_submissions()} · Folio</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<main class="h-svh overflow-y-auto overscroll-contain pt-28 pb-28">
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

		{#snippet actions()}
			<div class="flex items-center gap-1.5">
				{#if data.submission.status === 'draft'}
					<Button
						type="submit"
						form="submission-form"
						formaction="?/saveAndTest"
						variant="glass"
						size="icon"
						class="rounded-full"
						disabled={actionPending || formPending}
						onclick={(event) => submissionForm?.prepareReview(event)}
						aria-label={m.submission_test_online()}
					>
						<Play />
					</Button>
				{:else}
					<Button
						variant="glass"
						size="icon"
						class="rounded-full"
						href={testHref}
						aria-label={m.submission_test_online()}
					>
						<Play />
					</Button>
				{/if}
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								variant="glass"
								size="icon"
								class="rounded-full"
								aria-label={m.submission_more_actions()}
								disabled={actionPending}><Ellipsis /></Button
							>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end">
						<DropdownMenu.Group>
							{#if data.submission.folio}
								<DropdownMenu.Item>
									{#snippet child({ props })}
										<a
											{...props}
											href={resolve(localizeHref('/folio/' + data.submission.id) as Pathname)}
											><ArrowUpRight />{m.submission_view_folio()}</a
										>
									{/snippet}
								</DropdownMenu.Item>
							{/if}
							{#if data.submission.folio?.isPublic}
								<DropdownMenu.Item onSelect={() => (unpublishDialogOpen = true)}
									><EyeOff />{m.submission_unpublish()}</DropdownMenu.Item
								>
							{/if}
							<DropdownMenu.Item variant="destructive" onSelect={() => (deleteDialogOpen = true)}
								><Trash2 />{m.submission_delete()}</DropdownMenu.Item
							>
						</DropdownMenu.Group>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			</div>
		{/snippet}
	</FolioPageHeader>

	<div class="mx-auto w-full max-w-4xl px-5 sm:px-8 lg:px-12">
		{#if data.submission.status !== 'draft'}
			<Alert.Root
				class="mb-8"
				variant={data.submission.status === 'rejected' ? 'destructive' : 'default'}
			>
				{#if data.submission.status === 'pre_review'}
					<Clock />
					<Alert.Title>{m.submission_pre_review()}</Alert.Title>
					<Alert.Description>{m.submission_pre_review_hint()}</Alert.Description>
				{:else if data.submission.status === 'submitted'}
					<Clock />
					<Alert.Title>{m.submission_submitted()}</Alert.Title>
					<Alert.Description>{m.submission_pending_hint()}</Alert.Description>
				{:else if data.submission.status === 'rejected'}
					<MessageSquare />
					<Alert.Title>{m.submission_rejected()}</Alert.Title>
					<Alert.Description class="whitespace-pre-line">
						{data.submission.reviewMessage || m.submission_rejected_hint()}
					</Alert.Description>
				{:else}
					<CircleCheck />
					<Alert.Title>{m.submission_published()}</Alert.Title>
					<Alert.Description>{m.submission_approval_saved()}</Alert.Description>
				{/if}
				<form
					method="POST"
					action="?/edit"
					use:enhance={actionWithToast}
					class="col-start-2 mt-3 flex justify-end"
				>
					<Button
						type="submit"
						variant="outline"
						size="sm"
						class="rounded-full"
						disabled={actionPending}
					>
						{#if actionPending}
							<Spinner data-icon="inline-start" />
						{:else}
							<FilePenLine data-icon="inline-start" />
						{/if}
						{m.submission_reedit()}
					</Button>
				</form>
			</Alert.Root>
		{/if}
		<Dialog.Root bind:open={unpublishDialogOpen}>
			<Dialog.Content class="sm:max-w-sm" closeLabel={m.dialog_close()}>
				<Dialog.Header
					><Dialog.Title>{m.submission_unpublish()}</Dialog.Title><Dialog.Description
						>{m.submission_unpublish_warning()}</Dialog.Description
					></Dialog.Header
				>
				<Dialog.Footer>
					<Button
						variant="outline"
						onclick={() => (unpublishDialogOpen = false)}
						disabled={actionPending}><X data-icon="inline-start" />{m.account_cancel()}</Button
					>
					<form method="POST" action="?/unpublish" use:enhance={actionWithToast}>
						<Button type="submit" variant="destructive" disabled={actionPending}>
							{#if actionPending}<Spinner data-icon="inline-start" />{:else}<EyeOff
									data-icon="inline-start"
								/>{/if}{m.submission_unpublish()}
						</Button>
					</form>
				</Dialog.Footer>
			</Dialog.Content>
		</Dialog.Root>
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
			<FolioSubmissionForm
				bind:this={submissionForm}
				formId="submission-form"
				submission={data.submission}
				isUpdate={!!data.submission.folio}
				onSubmittingChange={(submitting) => (formPending = submitting)}
			/>
		{:else}
			<FolioSubmissionFields submission={data.submission} editable={false} sectioned />
		{/if}
	</div>
</main>
