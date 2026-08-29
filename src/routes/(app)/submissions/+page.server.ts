import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { getLocale } from '$lib/paraglide/runtime';
import { contentLanguageSchema, CONTENT_LANGUAGES } from '$lib/content-language';
import {
	createSubmission,
	getUserSubmission,
	getUserSubmissions,
	saveSubmissionDraft,
	setOwnedFolioPublication,
	startEditing,
	SubmissionError,
	submitForReview,
	type DraftInput
} from '$lib/server/folio/submission/service';
import type { Actions, PageServerLoad } from './$types';
import { MediaValidationError } from '$lib/server/media';

function requireUser(event: RequestEvent) {
	if (!event.locals.user) redirect(303, '/?auth=sign-in');
	return event.locals.user;
}

function mediaBucket(event: RequestEvent) {
	const bucket = event.platform?.env.MEDIA_BUCKET;
	if (!bucket) throw new SubmissionError('当前环境未配置媒体存储。', 500);
	return bucket;
}

function value(data: FormData, name: string) {
	return data.get(name)?.toString() ?? '';
}

function file(data: FormData, name: string) {
	const entry = data.get(name);
	return entry instanceof File && entry.size ? entry : null;
}

function draftInput(data: FormData): DraftInput {
	const currentLanguage = contentLanguageSchema.safeParse(value(data, 'current_language'));
	if (!currentLanguage.success) throw new SubmissionError('内容语言无效。');
	return {
		currentLanguage: currentLanguage.data,
		direction: value(data, 'direction'),
		rules: value(data, 'rules'),
		relatedPerson: value(data, 'related_person'),
		publishOnApproval: data.get('publish_on_approval') === 'on',
		removeImagePortrait: data.get('remove_image_portrait') === 'on',
		removeBgm: data.get('remove_bgm') === 'on',
		themes: data.getAll('theme_names').map(String),
		translations: CONTENT_LANGUAGES.map((lang) => ({
			lang,
			title: value(data, `title_${lang}`),
			subtitle: value(data, `subtitle_${lang}`),
			introduction: value(data, `introduction_${lang}`)
		}))
	};
}

function actionFailure(error: unknown, action: string) {
	if (error instanceof SubmissionError) {
		return fail(error.status, { action, message: error.message });
	}
	if (error instanceof MediaValidationError) {
		return fail(400, { action, message: error.message });
	}
	console.error(`Submission action ${action} failed`, error);
	return fail(500, { action, message: '操作失败，请稍后重试。' });
}

export const load: PageServerLoad = async (event) => {
	const user = requireUser(event);
	const submissions = await getUserSubmissions(user.id);
	const selectedId = event.url.searchParams.get('id') ?? submissions[0]?.id ?? '';
	const selected = selectedId ? await getUserSubmission(user.id, selectedId) : null;
	if (selectedId && !selected) redirect(303, '/submissions');
	return { submissions, selected, currentLanguage: getLocale() };
};

export const actions: Actions = {
	create: async (event) => {
		const user = requireUser(event);
		const id = await createSubmission(user.id, getLocale());
		redirect(303, `/submissions?id=${id}`);
	},
	save: async (event) => {
		const user = requireUser(event);
		const data = await event.request.formData();
		const id = value(data, 'id');
		try {
			await saveSubmissionDraft(mediaBucket(event), user.id, id, draftInput(data), {
				imageLandscape: file(data, 'image_landscape_file'),
				imagePortrait: file(data, 'image_portrait_file'),
				bgm: file(data, 'bgm_file')
			});
			return { action: 'save', success: true, message: '草稿已保存。' };
		} catch (error) {
			return actionFailure(error, 'save');
		}
	},
	saveAndSubmit: async (event) => {
		const user = requireUser(event);
		const data = await event.request.formData();
		const id = value(data, 'id');
		try {
			await saveSubmissionDraft(mediaBucket(event), user.id, id, draftInput(data), {
				imageLandscape: file(data, 'image_landscape_file'),
				imagePortrait: file(data, 'image_portrait_file'),
				bgm: file(data, 'bgm_file')
			});
			await submitForReview(user.id, id);
			return { action: 'saveAndSubmit', success: true, message: '投稿已保存并提交审核。' };
		} catch (error) {
			return actionFailure(error, 'saveAndSubmit');
		}
	},
	submit: async (event) => {
		const user = requireUser(event);
		const id = value(await event.request.formData(), 'id');
		try {
			await submitForReview(user.id, id);
			return { action: 'submit', success: true, message: '投稿已提交审核。' };
		} catch (error) {
			return actionFailure(error, 'submit');
		}
	},
	edit: async (event) => {
		const user = requireUser(event);
		const id = value(await event.request.formData(), 'id');
		try {
			await startEditing(user.id, id);
			return { action: 'edit', success: true, message: '已进入编辑状态。' };
		} catch (error) {
			return actionFailure(error, 'edit');
		}
	},
	publication: async (event) => {
		const user = requireUser(event);
		const data = await event.request.formData();
		try {
			await setOwnedFolioPublication(user.id, value(data, 'id'), value(data, 'public') === 'true');
			return { action: 'publication', success: true, message: '发布状态已更新。' };
		} catch (error) {
			return actionFailure(error, 'publication');
		}
	}
};
