import { fail, type RequestEvent } from '@sveltejs/kit';
import { z } from 'zod';
import { setFolioBookmark } from './service';

const requestSchema = z.object({
	folioId: z.uuid(),
	bookmarked: z.enum(['true', 'false']).transform((value) => value === 'true')
});

export async function setBookmarkAction({ request, locals }: RequestEvent) {
	if (!locals.user) return fail(401, { bookmarkError: 'Authentication required' });

	const formData = await request.formData();
	const parsed = requestSchema.safeParse({
		folioId: formData.get('folioId'),
		bookmarked: formData.get('bookmarked')
	});
	if (!parsed.success) return fail(400, { bookmarkError: 'Invalid bookmark request' });

	const isBookmarked = await setFolioBookmark(
		locals.user.id,
		parsed.data.folioId,
		parsed.data.bookmarked
	);
	if (isBookmarked === null) return fail(404, { bookmarkError: 'Folio not found' });

	return { folioId: parsed.data.folioId, isBookmarked };
}
