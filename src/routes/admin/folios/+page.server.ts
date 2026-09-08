import { m } from '$lib/paraglide/messages';
import { fail, type RequestEvent } from '@sveltejs/kit';
import { getAdminSoulers, getAdminThemes } from '$lib/server/admin/repository';
import { getAdminFolios } from '$lib/server/folio/service';
import {
	approveSubmission,
	getAdminPendingSubmissions,
	rejectSubmission,
	SubmissionError
} from '$lib/server/folio/submission/service';
import type { Actions, PageServerLoad } from './$types';

function text(data: FormData, name: string) {
	return data.get(name)?.toString().trim() ?? '';
}

function bucket(event: RequestEvent) {
	const mediaBucket = event.platform?.env.MEDIA_BUCKET;
	if (!mediaBucket) throw new SubmissionError(m.submission_storage_missing(), 500);
	return mediaBucket;
}

function actionFailure(error: unknown, action: string) {
	if (error instanceof SubmissionError)
		return fail(error.status, { action, message: error.message });
	console.error(`Admin review action ${action} failed`, error);
	return fail(500, { action, message: m.submission_review_retry() });
}

export const load: PageServerLoad = async () => {
	const [submissions, folios, themes, soulers] = await Promise.all([
		getAdminPendingSubmissions(),
		getAdminFolios(),
		getAdminThemes(),
		getAdminSoulers()
	]);
	return {
		submissions,
		folios,
		themes,
		soulers
	};
};

export const actions: Actions = {
	approve: async (event) => {
		const data = await event.request.formData();
		try {
			await approveSubmission(bucket(event), text(data, 'id'), {
				themeIds: data.getAll('theme_ids').map(String),
				soulerId: text(data, 'souler_id') || null
			});
			return { action: 'approve', success: true, message: m.submission_approval_saved() };
		} catch (error) {
			return actionFailure(error, 'approve');
		}
	},
	reject: async (event) => {
		const data = await event.request.formData();
		try {
			await rejectSubmission(text(data, 'id'), text(data, 'review_message'));
			return { action: 'reject', success: true, message: m.submission_rejection_saved() };
		} catch (error) {
			return actionFailure(error, 'reject');
		}
	}
};
