import { m } from '$lib/paraglide/messages';
import { localizeHref } from '$lib/paraglide/runtime';
import { redirect } from '@sveltejs/kit';
import {
	deleteUserSubmission,
	getUserSubmission,
	saveSubmissionDraft,
	setOwnedFolioPublication,
	startEditing,
	submitForReview
} from '$lib/server/folio/submission/service';
import type { Actions, PageServerLoad } from './$types';
import {
	formFile,
	formValue,
	requireSubmissionUser,
	submissionActionFailure,
	submissionBucket,
	submissionDraftInput
} from '../form';

export const load: PageServerLoad = async (event) => {
	const user = requireSubmissionUser(event);
	const submission = await getUserSubmission(user.id, event.params.id);
	if (!submission) redirect(303, localizeHref('/submissions'));
	return { submission };
};

async function save(event: Parameters<NonNullable<Actions['save']>>[0], submit: boolean) {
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
			}
		);
		if (submit) {
			await submitForReview(user.id, event.params.id);
			return { action: 'saveAndSubmit', success: true, message: m.submission_sent() };
		}
		return { action: 'save', success: true, message: m.submission_saved() };
	} catch (error) {
		return submissionActionFailure(error, submit ? 'saveAndSubmit' : 'save');
	}
}

export const actions: Actions = {
	save: (event) => save(event, false),
	saveAndSubmit: (event) => save(event, true),
	edit: async (event) => {
		const user = requireSubmissionUser(event);
		try {
			await startEditing(user.id, event.params.id);
			return { action: 'edit', success: true, message: m.submission_editing() };
		} catch (error) {
			return submissionActionFailure(error, 'edit');
		}
	},
	publication: async (event) => {
		const user = requireSubmissionUser(event);
		const data = await event.request.formData();
		try {
			await setOwnedFolioPublication(
				user.id,
				event.params.id,
				formValue(data, 'public') === 'true'
			);
			return { action: 'publication', success: true, message: m.submission_publication_updated() };
		} catch (error) {
			return submissionActionFailure(error, 'publication');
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
