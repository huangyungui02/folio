import { redirect } from '@sveltejs/kit';
import { getLocale } from '$lib/paraglide/runtime';
import { createSubmission } from '$lib/server/folio/submission/service';
import type { Actions, PageServerLoad } from './$types';
import { requireSubmissionUser, submissionActionFailure, submissionDraftInput } from '../form';

export const load: PageServerLoad = (event) => {
	requireSubmissionUser(event);
	return { currentLanguage: getLocale() };
};

export const actions: Actions = {
	default: async (event) => {
		const user = requireSubmissionUser(event);
		const data = await event.request.formData();
		let id: string;
		try {
			id = await createSubmission(user.id, submissionDraftInput(data, true));
		} catch (error) {
			return submissionActionFailure(error, 'create');
		}
		redirect(303, `/submissions/${id}`);
	}
};
