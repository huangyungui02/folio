import { fail, type RequestEvent } from '@sveltejs/kit';
import { getAdminSoulers, getAdminThemes } from '$lib/server/admin/repository';
import {
	approveSubmission,
	getAdminSubmissions,
	rejectSubmission,
	SubmissionError
} from '$lib/server/folio/submission/service';
import type { Actions, PageServerLoad } from './$types';

function text(data: FormData, name: string) {
	return data.get(name)?.toString().trim() ?? '';
}

function bucket(event: RequestEvent) {
	const mediaBucket = event.platform?.env.MEDIA_BUCKET;
	if (!mediaBucket) throw new SubmissionError('当前环境未配置 MEDIA_BUCKET。', 500);
	return mediaBucket;
}

function actionFailure(error: unknown, action: string) {
	if (error instanceof SubmissionError)
		return fail(error.status, { action, message: error.message });
	console.error(`Admin review action ${action} failed`, error);
	return fail(500, { action, message: '审核操作失败，请稍后重试。' });
}

export const load: PageServerLoad = async ({ url }) => {
	const [submissions, themes, soulers] = await Promise.all([
		getAdminSubmissions(),
		getAdminThemes(),
		getAdminSoulers()
	]);
	const selectedId = url.searchParams.get('id') ?? submissions[0]?.id ?? '';
	return {
		submissions,
		themes,
		soulers,
		selected: submissions.find((submission) => submission.id === selectedId) ?? null
	};
};

export const actions: Actions = {
	approve: async (event) => {
		const data = await event.request.formData();
		try {
			await approveSubmission(bucket(event), text(data, 'id'), {
				themeIds: data.getAll('theme_ids').map(String),
				soulerId: text(data, 'souler_id') || null,
				reviewMessage: text(data, 'review_message'),
				publishOnApproval: data.get('publish_on_approval') === 'on'
			});
			return { action: 'approve', success: true, message: '投稿已通过并同步到正式 Folio。' };
		} catch (error) {
			return actionFailure(error, 'approve');
		}
	},
	reject: async (event) => {
		const data = await event.request.formData();
		try {
			await rejectSubmission(text(data, 'id'), text(data, 'review_message'));
			return { action: 'reject', success: true, message: '投稿已拒绝。' };
		} catch (error) {
			return actionFailure(error, 'reject');
		}
	}
};
