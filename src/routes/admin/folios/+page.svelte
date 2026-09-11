<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import { enhance } from '$app/forms';
	import Check from '@lucide/svelte/icons/check';
	import Inbox from '@lucide/svelte/icons/inbox';
	import X from '@lucide/svelte/icons/x';
	import { toast } from 'svelte-sonner';
	import type { SubmitFunction } from '@sveltejs/kit';
	import FolioSubmissionFields from '$lib/components/folio-submission-fields.svelte';
	import * as Alert from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Empty from '$lib/components/ui/empty';
	import * as Field from '$lib/components/ui/field';
	import { NativeSelect } from '$lib/components/ui/native-select';
	import { Textarea } from '$lib/components/ui/textarea';
	import * as ToggleGroup from '$lib/components/ui/toggle-group';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	type ReviewFilter = 'pending' | 'unpublished' | 'published';
	type Submission = PageData['submissions'][number];
	type Folio = PageData['folios'][number];

	const statusLabel = {
		pending: m.submission_pending,
		unpublished: m.submission_unpublished,
		published: m.submission_published
	} as const;

	const submissionTitle = (submission: Submission) =>
		submission.translations[submission.primaryLocale]?.title ??
		Object.values(submission.translations)[0]?.title ??
		m.submission_untitled();

	const folioTitle = (folio: Folio) =>
		folio.translations.find((item) => item.lang === folio.primaryLocale)?.title ??
		folio.translations[0]?.title ??
		m.submission_untitled();

	const themeName = (theme: PageData['themes'][number]) =>
		theme.translations.find((translation) => translation.lang === getLocale())?.name ??
		theme.translations[0]?.name ??
		theme.key;

	const soulerName = (souler: PageData['soulers'][number]) =>
		souler.translations.find((translation) => translation.lang === getLocale())?.name ??
		souler.translations[0]?.name ??
		souler.wikiId ??
		souler.id;

	const formalThemeNames = (folio: Folio) =>
		folio.themes.flatMap((entry) => {
			const theme = data.themes.find((item) => item.id === entry.themeId);
			return theme ? [themeName(theme)] : [];
		});

	const formalSoulerName = (folio: Folio) => {
		const souler = data.soulers.find((item) => item.id === folio.soulerId);
		return souler ? soulerName(souler) : null;
	};

	const formalFields = (folio: Folio) => ({
		primaryLocale: folio.primaryLocale,
		translations: Object.fromEntries(
			folio.translations.map(({ lang, title, subtitle, introduction }) => [
				lang,
				{ title, subtitle, introduction }
			])
		),
		themes: formalThemeNames(folio),
		instructions: folio.instructions,
		relatedPerson: formalSoulerName(folio),
		imageLandscapeUrl: folio.imageLandscapeUrl,
		imagePortraitUrl: folio.imagePortraitUrl,
		bgmUrl: folio.bgmUrl
	});

	let filter = $state<ReviewFilter>('pending');
	let selectedId = $state('');
	let rejectionDialogOpen = $state(false);

	const filteredFolios = $derived(
		data.folios.filter((folio) => folio.isPublic === (filter === 'published'))
	);
	const selectedSubmission = $derived(
		filter === 'pending'
			? (data.submissions.find((submission) => submission.id === selectedId) ??
					data.submissions[0] ??
					null)
			: null
	);
	const selectedFolio = $derived(
		filter !== 'pending'
			? (filteredFolios.find((folio) => folio.id === selectedId) ?? filteredFolios[0] ?? null)
			: null
	);
	const selectedThemeIds = $derived(
		new Set(selectedSubmission?.folio?.themes.map((theme) => theme.themeId) ?? [])
	);

	function selectFilter(value: string) {
		if (value) filter = value as ReviewFilter;
	}

	const reviewWithToast = (onSuccess?: () => void): SubmitFunction => {
		return () => {
			return async ({ result, update }) => {
				await update({ reset: false });
				if (result.type === 'success') {
					toast.success(result.data?.message ?? m.submission_review_success());
					onSuccess?.();
				} else if (result.type === 'failure') {
					toast.error(result.data?.message ?? m.submission_review_failure());
				}
			};
		};
	};
</script>

<main class="min-w-0 flex-1 overflow-y-auto bg-background px-6 py-10 text-foreground lg:px-12">
	<div class="mx-auto grid max-w-7xl gap-8 xl:grid-cols-[18rem_minmax(0,1fr)]">
		<aside class="flex flex-col gap-5">
			<div>
				<p class="text-xs tracking-[0.18em] text-muted-foreground uppercase">
					{m.submission_review_queue()}
				</p>
				<h1 class="mt-2 font-serif text-2xl">{m.submission_review_title()}</h1>
				<p class="mt-2 text-sm leading-6 text-muted-foreground">{m.submission_review_hint()}</p>
			</div>
			<ToggleGroup.Root
				type="single"
				value={filter}
				onValueChange={selectFilter}
				variant="outline"
				size="sm"
				class="w-full"
			>
				<ToggleGroup.Item value="pending" class="flex-1">
					{m.submission_pending()}
				</ToggleGroup.Item>
				<ToggleGroup.Item value="unpublished" class="flex-1">
					{m.submission_unpublished()}
				</ToggleGroup.Item>
				<ToggleGroup.Item value="published" class="flex-1">
					{m.submission_published()}
				</ToggleGroup.Item>
			</ToggleGroup.Root>
			<nav class="flex flex-col gap-2" aria-label={m.submission_review_list()}>
				{#if filter === 'pending'}
					{#each data.submissions as submission (submission.id)}
						<button
							type="button"
							onclick={() => (selectedId = submission.id)}
							class={[
								'w-full truncate rounded-xl border px-4 py-3 text-left font-serif text-sm transition-colors',
								selectedSubmission?.id === submission.id
									? 'border-primary/25 bg-card shadow-xs'
									: 'border-transparent hover:bg-card/60'
							]}
						>
							{submissionTitle(submission)}
						</button>
					{/each}
				{:else}
					{#each filteredFolios as folio (folio.id)}
						<button
							type="button"
							onclick={() => (selectedId = folio.id)}
							class={[
								'w-full truncate rounded-xl border px-4 py-3 text-left font-serif text-sm transition-colors',
								selectedFolio?.id === folio.id
									? 'border-primary/25 bg-card shadow-xs'
									: 'border-transparent hover:bg-card/60'
							]}
						>
							{folioTitle(folio)}
						</button>
					{/each}
				{/if}
			</nav>
		</aside>

		<section class="min-w-0">
			{#if selectedSubmission}
				{@const submission = selectedSubmission}
				<div class="flex flex-col gap-6">
					<div class="flex flex-wrap items-start justify-between gap-4">
						<div>
							<Badge>{m.submission_pending()}</Badge>
							<h2 class="mt-3 font-serif text-3xl">{submissionTitle(submission)}</h2>
							<p class="mt-2 text-sm text-muted-foreground">
								{m.submission_author({ name: submission.user.name, id: submission.user.id })}
							</p>
						</div>
					</div>

					{#if submission.reviewMessage}
						<Alert.Root variant={submission.status === 'rejected' ? 'destructive' : 'default'}>
							<Alert.Title>{m.submission_latest_review()}</Alert.Title>
							<Alert.Description class="whitespace-pre-line">
								{submission.reviewMessage}
							</Alert.Description>
						</Alert.Root>
					{/if}

					<FolioSubmissionFields {submission} editable={false} sectioned />
					<form
						method="POST"
						action="?/approve"
						use:enhance={reviewWithToast()}
						class="flex flex-col gap-7 rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7"
					>
						<input type="hidden" name="id" value={submission.id} />
						<h2 class="font-serif text-xl">{m.submission_associations()}</h2>
						<Field.Field>
							<Field.FieldLabel for="review-souler"
								>{m.submission_official_person()}</Field.FieldLabel
							>
							<NativeSelect
								id="review-souler"
								name="souler_id"
								value={submission.folio?.soulerId ?? ''}
								class="w-full"
							>
								<option value="">{m.submission_no_person()}</option>
								{#each data.soulers as souler (souler.id)}
									<option value={souler.id}>{soulerName(souler)}</option>
								{/each}
							</NativeSelect>
						</Field.Field>

						<Field.FieldSet>
							<Field.FieldLegend variant="label">
								{m.submission_official_themes()}
							</Field.FieldLegend>
							<Field.FieldGroup class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
								{#each data.themes as theme (theme.id)}
									<Field.Field orientation="horizontal">
										<Checkbox
											id={`review-theme-${theme.id}`}
											name="theme_ids"
											value={theme.id}
											checked={selectedThemeIds.has(theme.id)}
										/>
										<Field.FieldLabel for={`review-theme-${theme.id}`}>
											{themeName(theme)}
										</Field.FieldLabel>
									</Field.Field>
								{/each}
							</Field.FieldGroup>
						</Field.FieldSet>

						<div class="flex flex-wrap items-center gap-3">
							<Button
								type="button"
								variant="destructive"
								onclick={() => (rejectionDialogOpen = true)}
							>
								<X data-icon="inline-start" />{m.submission_reject()}
							</Button>
							<Button type="submit">
								<Check data-icon="inline-start" />{m.submission_approve()}
							</Button>
						</div>
					</form>
				</div>
			{:else if selectedFolio}
				{@const folio = selectedFolio}
				<div class="flex flex-col gap-6">
					<header>
						<Badge variant="secondary">{statusLabel[filter]()}</Badge>
						<h2 class="mt-3 font-serif text-3xl">{folioTitle(folio)}</h2>
						{#if folio.user}
							<p class="mt-2 text-sm text-muted-foreground">{folio.user.name}</p>
						{/if}
					</header>
					<FolioSubmissionFields submission={formalFields(folio)} editable={false} sectioned />
				</div>
			{:else}
				<Empty.Root class="min-h-[32rem] border">
					<Empty.Header>
						<Empty.Media variant="icon"><Inbox /></Empty.Media>
						<Empty.Title>{m.submission_review_empty()}</Empty.Title>
						<Empty.Description>{m.submission_review_empty_hint()}</Empty.Description>
					</Empty.Header>
				</Empty.Root>
			{/if}
		</section>
	</div>
</main>

{#if selectedSubmission}
	<Dialog.Root bind:open={rejectionDialogOpen}>
		<Dialog.Content class="sm:max-w-md" closeLabel={m.dialog_close()}>
			<form
				method="POST"
				action="?/reject"
				use:enhance={reviewWithToast(() => (rejectionDialogOpen = false))}
				class="flex flex-col gap-6"
			>
				<input type="hidden" name="id" value={selectedSubmission.id} />
				<Dialog.Header>
					<Dialog.Title>{m.submission_reject()}</Dialog.Title>
					<Dialog.Description>{m.submission_rejection_hint()}</Dialog.Description>
				</Dialog.Header>
				<Field.Field>
					<Field.FieldLabel for="rejection-message">
						{m.submission_rejection_reason()}
					</Field.FieldLabel>
					<Textarea id="rejection-message" name="review_message" rows={5} required />
				</Field.Field>
				<Dialog.Footer>
					<Button type="button" variant="outline" onclick={() => (rejectionDialogOpen = false)}>
						{m.account_cancel()}
					</Button>
					<Button type="submit" variant="destructive">
						<X data-icon="inline-start" />{m.submission_reject()}
					</Button>
				</Dialog.Footer>
			</form>
		</Dialog.Content>
	</Dialog.Root>
{/if}
