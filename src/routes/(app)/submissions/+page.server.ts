import { getUserSubmissions } from '$lib/server/folio/submission/service';
import type { PageServerLoad } from './$types';
import { requireSubmissionUser } from './form';

export const load: PageServerLoad = async (event) => {
	const user = requireSubmissionUser(event);
	return { submissions: await getUserSubmissions(user.id) };
};
