import { redirect } from '@sveltejs/kit';
import { getLocale, localizeHref } from '$lib/paraglide/runtime';
import { createSubmission } from '$lib/server/folio/submission/service';
import type { Actions, PageServerLoad } from './$types';
import {
	formFile,
	requireSubmissionUser,
	submissionActionFailure,
	submissionBucket,
	submissionDraftInput
} from '../form';

export const load: PageServerLoad = (event) => {
	requireSubmissionUser(event);
	return { primaryLocale: getLocale() };
};

async function save(event: Parameters<NonNullable<Actions['save']>>[0], submit: boolean) {
	const user = requireSubmissionUser(event);
	const data = await event.request.formData();
	let id: string;
	try {
		id = await createSubmission(
			submissionBucket(event),
			user.id,
			submissionDraftInput(data),
			{
				imageLandscape: formFile(data, 'image_landscape_file'),
				imagePortrait: formFile(data, 'image_portrait_file'),
				bgm: formFile(data, 'bgm_file')
			},
			submit
		);
	} catch (error) {
		return submissionActionFailure(error, submit ? 'saveAndSubmit' : 'save');
	}
	redirect(303, localizeHref(`/submissions/${id}`));
}

export const actions: Actions = {
	save: (event) => save(event, false),
	saveAndSubmit: (event) => save(event, true)
};
