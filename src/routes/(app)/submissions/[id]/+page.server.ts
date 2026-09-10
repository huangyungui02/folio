import { m } from '$lib/paraglide/messages';
import { localizeHref } from '$lib/paraglide/runtime';
import { redirect } from '@sveltejs/kit';
import {
	deleteUserSubmission,
	getUserSubmission,
	saveSubmissionDraft,
	unpublishOwnedFolio,
	startEditing,
	submitForReview
} from '$lib/server/folio/submission/service';
import type { Actions, PageServerLoad } from './$types';
import {
	formFile,
	requireSubmissionUser,
	submissionActionFailure,
	submissionBucket,
	submissionDraftInput,
	submissionReviewQueue
} from '../form';

export const load: PageServerLoad = async (event) => {
	const user = requireSubmissionUser(event);
	const submission = await getUserSubmission(user.id, event.params.id);
	if (!submission) redirect(303, localizeHref('/submissions'));
	return {
		submission,
		testIncomplete: event.url.searchParams.get('test') === 'incomplete',
		submitFailed: event.url.searchParams.get('submit') === 'failed'
	};
};

async function save(
	event: Parameters<NonNullable<Actions['save']>>[0],
	action: 'save' | 'submit' | 'test'
) {
	const user = requireSubmissionUser(event);
	const data = await event.request.formData();
	try {
		await saveSubmissionDraft(
			submissionBucket(event),
			user.id,
			event.params.id,
			submissionDraftInput(data),
			{
				imageLandscape: formFile(data, 'image_landscape_file'),
				imagePortrait: formFile(data, 'image_portrait_file'),
				bgm: formFile(data, 'bgm_file')
			},
			action === 'test'
		);
		if (action === 'submit') {
			await submitForReview(submissionReviewQueue(event), user.id, event.params.id);
			return { action: 'saveAndSubmit', success: true, message: m.submission_sent() };
		}
	} catch (error) {
		return submissionActionFailure(
			error,
			action === 'submit' ? 'saveAndSubmit' : action === 'test' ? 'saveAndTest' : 'save'
		);
	}
	if (action === 'test') redirect(303, localizeHref(`/submissions/${event.params.id}/test`));
	return { action: 'save', success: true, message: m.submission_saved() };
}

export const actions: Actions = {
	save: (event) => save(event, 'save'),
	saveAndSubmit: (event) => save(event, 'submit'),
	saveAndTest: (event) => save(event, 'test'),
	edit: async (event) => {
		const user = requireSubmissionUser(event);
		try {
			await startEditing(user.id, event.params.id);
			return { action: 'edit', success: true, message: m.submission_editing() };
		} catch (error) {
			return submissionActionFailure(error, 'edit');
		}
	},
	unpublish: async (event) => {
		const user = requireSubmissionUser(event);
		try {
			await unpublishOwnedFolio(user.id, event.params.id);
			return { action: 'unpublish', success: true, message: m.submission_unpublished() };
		} catch (error) {
			return submissionActionFailure(error, 'unpublish');
		}
	},
	delete: async (event) => {
		const user = requireSubmissionUser(event);
		try {
			await deleteUserSubmission(submissionBucket(event), user.id, event.params.id);
		} catch (error) {
			return submissionActionFailure(error, 'delete');
		}
		redirect(303, localizeHref('/submissions'));
	}
};
