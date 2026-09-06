<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Check from '@lucide/svelte/icons/check';
	import Inbox from '@lucide/svelte/icons/inbox';
	import X from '@lucide/svelte/icons/x';
	import { toast } from 'svelte-sonner';
	import type { SubmitFunction } from '@sveltejs/kit';
	import FolioSubmissionFields from '$lib/components/folio-submission-fields.svelte';
	import * as Alert from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import * as Empty from '$lib/components/ui/empty';
	import * as Field from '$lib/components/ui/field';
	import { NativeSelect } from '$lib/components/ui/native-select';
	import { Separator } from '$lib/components/ui/separator';
	import { Textarea } from '$lib/components/ui/textarea';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const statusLabel = {
		draft: m.submission_draft,
		submitted: m.submission_pending,
		approved: m.submission_approved,
		rejected: m.submission_rejected
	} as const;

	const title = (submission: PageData['submissions'][number]) =>
		submission.translations[submission.primaryLocale]?.title ??
		Object.values(submission.translations)[0]?.title ??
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

	const selectedThemeIds = $derived(
		new Set(data.selected?.folio?.themes.map((theme) => theme.themeId) ?? [])
	);

	const reviewWithToast: SubmitFunction = () => {
		return async ({ result, update }) => {
			await update({ reset: false });
			if (result.type === 'success')
				toast.success(result.data?.message ?? m.submission_review_success());
			else if (result.type === 'failure')
				toast.error(result.data?.message ?? m.submission_review_failure());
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
			<nav class="flex flex-col gap-2" aria-label={m.submission_review_list()}>
				{#each data.submissions as submission (submission.id)}
					<a
						href={resolve(`/admin/folios?id=${submission.id}`)}
						class={[
							'flex flex-col gap-2 rounded-xl border px-4 py-3 transition-colors',
							data.selected?.id === submission.id
								? 'border-primary/25 bg-card shadow-xs'
								: 'border-transparent hover:bg-card/60'
						]}
					>
						<span class="truncate font-serif text-sm">{title(submission)}</span>
						<span class="flex flex-wrap items-center gap-2">
							<Badge variant={submission.status === 'submitted' ? 'default' : 'secondary'}>
								{statusLabel[submission.status]()}
							</Badge>
							{#if submission.folio?.isPublic}<Badge variant="outline"
									>{m.submission_public()}</Badge
								>{/if}
						</span>
						<span class="truncate text-xs text-muted-foreground">{submission.user.email}</span>
					</a>
				{/each}
			</nav>
		</aside>

		<section class="min-w-0">
			{#if data.selected}
				{@const submission = data.selected}
				<div class="flex flex-col gap-6">
					<div class="flex flex-wrap items-start justify-between gap-4">
						<div>
							<div class="flex items-center gap-2">
								<Badge variant={submission.status === 'submitted' ? 'default' : 'secondary'}>
									{statusLabel[submission.status]()}
								</Badge>
								{#if submission.folio?.isPublic}<Badge variant="outline"
										>{m.submission_live_public()}</Badge
									>{/if}
							</div>
							<h2 class="mt-3 font-serif text-3xl">{title(submission)}</h2>
							<p class="mt-2 text-sm text-muted-foreground">
								{m.submission_author({ name: submission.user.name, id: submission.user.id })}
							</p>
						</div>
					</div>

					{#if submission.reviewMessage}
						<Alert.Root variant={submission.status === 'rejected' ? 'destructive' : 'default'}>
							<Alert.Title>{m.submission_latest_review()}</Alert.Title>
							<Alert.Description>{submission.reviewMessage}</Alert.Description>
						</Alert.Root>
					{/if}

					<Card.Root>
						<Card.Header>
							<Card.Title>{m.submission_content()}</Card.Title>
							<Card.Description>{m.submission_readonly_hint()}</Card.Description>
						</Card.Header>
						<Card.Content>
							<FolioSubmissionFields {submission} editable={false} />
						</Card.Content>
					</Card.Root>

					<Card.Root>
						<Card.Header>
							<Card.Title>{m.submission_associations()}</Card.Title>
							<Card.Description>
								{m.submission_associations_hint()}
							</Card.Description>
						</Card.Header>
						<Card.Content class="flex flex-col gap-8">
							<Alert.Root>
								<Alert.Title>{m.submission_reference()}</Alert.Title>
								<Alert.Description>
									{m.submission_themes()}: {new Intl.ListFormat(getLocale()).format(
										submission.themes
									) || m.submission_not_provided()}<br />
									{m.submission_person()}: {submission.relatedPerson || m.submission_not_provided()}
								</Alert.Description>
							</Alert.Root>

							{#if submission.status === 'submitted'}
								<form
									method="POST"
									action="?/approve"
									use:enhance={reviewWithToast}
									class="flex flex-col gap-7"
								>
									<input type="hidden" name="id" value={submission.id} />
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
										<Field.FieldLegend variant="label"
											>{m.submission_official_themes()}</Field.FieldLegend
										>
										<Field.FieldDescription>{m.submission_themes_hint()}</Field.FieldDescription>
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

									<Field.Field orientation="horizontal">
										<Checkbox
											id="review-publish-on-approval"
											name="publish_on_approval"
											checked={submission.publishOnApproval}
										/>
										<Field.FieldContent>
											<Field.FieldLabel for="review-publish-on-approval">
												{m.submission_auto_publish()}
											</Field.FieldLabel>
										</Field.FieldContent>
									</Field.Field>

									<Field.Field>
										<Field.FieldLabel for="approval-message"
											>{m.submission_approval_message()}</Field.FieldLabel
										>
										<Textarea id="approval-message" name="review_message" rows={4} />
									</Field.Field>
									<Button type="submit" class="self-start">
										<Check data-icon="inline-start" />{m.submission_approve()}
									</Button>
								</form>

								<Separator />

								<form
									method="POST"
									action="?/reject"
									use:enhance={reviewWithToast}
									class="flex flex-col gap-4"
								>
									<input type="hidden" name="id" value={submission.id} />
									<Field.Field>
										<Field.FieldLabel for="rejection-message"
											>{m.submission_rejection_reason()}</Field.FieldLabel
										>
										<Textarea id="rejection-message" name="review_message" rows={4} required />
										<Field.FieldDescription>{m.submission_rejection_hint()}</Field.FieldDescription>
									</Field.Field>
									<Button type="submit" variant="destructive" class="self-start">
										<X data-icon="inline-start" />{m.submission_reject()}
									</Button>
								</form>
							{:else}
								<p class="text-sm leading-6 text-muted-foreground">
									{m.submission_review_pending_only()}
								</p>
							{/if}
						</Card.Content>
					</Card.Root>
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
