import { m } from '$lib/paraglide/messages';
import { localizeHref } from '$lib/paraglide/runtime';
import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { contentLanguageSchema, CONTENT_LANGUAGES } from '$lib/content-language';
import { SubmissionError, type DraftInput } from '$lib/server/folio/submission/service';
import type { FolioPreReviewMessage } from '$lib/server/folio/submission/schema';
import { MediaValidationError } from '$lib/server/media';

export function requireSubmissionUser(event: RequestEvent) {
	if (!event.locals.user) redirect(303, localizeHref('/?auth=sign-in'));
	return event.locals.user;
}

export function submissionBucket(event: RequestEvent) {
	const bucket = event.platform?.env.MEDIA_BUCKET;
	if (!bucket) throw new SubmissionError(m.submission_storage_missing(), 500);
	return bucket;
}

export function submissionReviewQueue(event: RequestEvent): Queue<FolioPreReviewMessage> {
	const queue = event.platform?.env.FOLIO_REVIEW_QUEUE;
	if (!queue) throw new SubmissionError(m.submission_retry(), 500);
	return queue;
}

export function formValue(data: FormData, name: string) {
	return data.get(name)?.toString() ?? '';
}

export function formFile(data: FormData, name: string) {
	const entry = data.get(name);
	return entry instanceof File && entry.size ? entry : null;
}

export function submissionDraftInput(data: FormData): DraftInput {
	const primaryLocale = contentLanguageSchema.safeParse(formValue(data, 'primary_locale'));
	if (!primaryLocale.success) throw new SubmissionError(m.submission_invalid_locale());
	return {
		primaryLocale: primaryLocale.data,
		instructions: formValue(data, 'instructions'),
		relatedPerson: formValue(data, 'related_person'),
		removeImagePortrait: data.get('remove_image_portrait') === 'on',
		removeBgm: data.get('remove_bgm') === 'on',
		themes: data.getAll('theme_names').map(String),
		translations: CONTENT_LANGUAGES.map((lang) => ({
			lang,
			title: formValue(data, `title_${lang}`),
			subtitle: formValue(data, `subtitle_${lang}`),
			introduction: formValue(data, `introduction_${lang}`)
		}))
	};
}

export function submissionActionFailure(error: unknown, action: string) {
	if (error instanceof SubmissionError)
		return fail(error.status, { action, message: error.message });
	if (error instanceof MediaValidationError) return fail(400, { action, message: error.message });
	console.error(`Submission action ${action} failed`, error);
	return fail(500, { action, message: m.submission_retry() });
}
