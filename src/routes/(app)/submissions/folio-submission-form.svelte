<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { enhance } from '$app/forms';
	import Send from '@lucide/svelte/icons/send';
	import Save from '@lucide/svelte/icons/save';
	import { toast } from 'svelte-sonner';
	import { flushSync, untrack, type ComponentProps } from 'svelte';
	import FolioSubmissionFields from '$lib/components/folio-submission-fields.svelte';
	import type { SubmitFunction } from '@sveltejs/kit';
	import { Button } from '$lib/components/ui/button';
	import { Spinner } from '$lib/components/ui/spinner';
	import { CONTENT_LANGUAGES, type ContentLanguage } from '$lib/content-language';
	import { localeNames } from '$lib/language';

	type SubmissionFormData = ComponentProps<typeof FolioSubmissionFields>['submission'];

	let {
		submission,
		isUpdate = false,
		formId,
		onSubmittingChange
	}: {
		submission: SubmissionFormData;
		isUpdate?: boolean;
		formId?: string;
		onSubmittingChange?: (submitting: boolean) => void;
	} = $props();
	let selectedLanguage = $state<ContentLanguage>(untrack(() => submission.primaryLocale));
	let primaryLocale = $state<ContentLanguage>(untrack(() => submission.primaryLocale));
	let submittingAction = $state<'save' | 'submit' | null>(null);
	const tabLanguages = $derived([
		primaryLocale,
		...CONTENT_LANGUAGES.filter((lang) => lang !== primaryLocale)
	]);

	export function prepareReview(event: MouseEvent) {
		const form = (event.currentTarget as HTMLButtonElement).form;
		if (!form) return;
		for (const lang of tabLanguages) {
			const fields = ['title', 'subtitle', 'introduction'].map(
				(field) =>
					form.elements.namedItem(`${field}_${lang}`) as HTMLInputElement | HTMLTextAreaElement
			);
			if (lang !== primaryLocale && fields.every((field) => !field.value.trim())) continue;
			const missing = fields.find((field) => !field.value.trim());
			if (!missing) continue;

			event.preventDefault();
			flushSync(() => {
				selectedLanguage = lang;
			});
			toast.error(m.submission_incomplete_language({ language: localeNames[lang] }));
			missing.focus({ preventScroll: true });
			missing.scrollIntoView({ block: 'center', inline: 'nearest' });
			return;
		}
	}

	const saveWithToast: SubmitFunction = ({ formElement, submitter }) => {
		submittingAction = submitter?.hasAttribute('formaction') ? 'submit' : 'save';
		onSubmittingChange?.(true);
		return async ({ result, update }) => {
			if (result.type === 'success') {
				for (const input of formElement.querySelectorAll<HTMLInputElement>('input[type=file]')) {
					input.value = '';
				}
				toast.success(result.data?.message ?? m.submission_success());
			} else if (result.type === 'failure') {
				toast.error(result.data?.message ?? m.submission_failure());
			}
			await update({ reset: false });
			submittingAction = null;
			onSubmittingChange?.(false);
		};
	};
</script>

<form
	id={formId}
	method="POST"
	action="?/save"
	enctype="multipart/form-data"
	use:enhance={saveWithToast}
	class="flex flex-col gap-5 pb-28"
>
	<FolioSubmissionFields {submission} editable bind:primaryLocale bind:selectedLanguage />

	<div
		class="pointer-events-none fixed inset-x-0 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] z-30"
	>
		<div class="mx-auto flex w-full max-w-4xl flex-wrap justify-end gap-3 px-5 sm:px-8 lg:px-12">
			<Button
				type="submit"
				variant="secondary"
				class="pointer-events-auto rounded-full shadow-lg"
				formnovalidate
				disabled={submittingAction !== null}
			>
				{#if submittingAction === 'save'}
					<Spinner data-icon="inline-start" />{m.submission_saving()}
				{:else}
					<Save data-icon="inline-start" />{m.submission_save()}
				{/if}
			</Button>
			<Button
				type="submit"
				formaction="?/saveAndSubmit"
				onclick={prepareReview}
				class="pointer-events-auto rounded-full shadow-lg"
				disabled={submittingAction !== null}
			>
				{#if submittingAction === 'submit'}
					<Spinner data-icon="inline-start" />{m.submission_submitting()}
				{:else}
					<Send data-icon="inline-start" />{isUpdate
						? m.submission_submit_update()
						: m.submission_submit()}
				{/if}
			</Button>
		</div>
	</div>
</form>
