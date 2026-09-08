import { error, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { localizeHref } from '$lib/paraglide/runtime';
import {
	getSubmissionTestDefinition,
	SubmissionError,
	SUBMISSION_TEST_CONFIG
} from '$lib/server/folio/submission/service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	if (!locals.user) redirect(303, localizeHref('/?auth=sign-in'));
	if (!z.uuid().safeParse(params.id).success) error(404, 'Submission not found.');
	try {
		const submission = await getSubmissionTestDefinition(locals.user.id, params.id);
		if (!submission) error(404, 'Submission not found.');
		return {
			test: SUBMISSION_TEST_CONFIG,
			folio: {
				id: submission.id,
				title: submission.folio.title,
				imageLandscapeUrl: submission.imageLandscapeUrl,
				imagePortraitUrl: submission.imagePortraitUrl,
				bgmUrl: submission.bgmUrl
			}
		};
	} catch (caught) {
		if (caught instanceof SubmissionError) {
			redirect(303, localizeHref(`/submissions/${params.id}?test=incomplete`));
		}
		throw caught;
	}
};
