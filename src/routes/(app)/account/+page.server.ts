import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { getAuth } from '$lib/server/auth';
import { getAccessStatus, redeemAccessCode } from '$lib/server/access/service';
import { InvalidRedemptionCodeError } from '$lib/server/access/code';
import { CodeAlreadyRedeemedError } from '$lib/server/access/repository';
import { getBookmarkedCount } from '$lib/server/folio/bookmark/service';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	let bookmarkedCount = 0;
	if (locals.user) {
		bookmarkedCount = await getBookmarkedCount(locals.user.id);
	}
	const access = locals.user ? getAccessStatus(locals.user.accessExpiresAt) : null;
	return {
		bookmarkedCount,
		access: access
			? {
					active: access.active,
					accessExpiresAt: access.accessExpiresAt?.toISOString() ?? ''
				}
			: null
	};
};

export const actions: Actions = {
	redeemCode: async (event) => {
		if (!event.locals.user) {
			return fail(401, { action: 'redeemCode', code: 'AUTH_REQUIRED' as const });
		}
		const formData = await event.request.formData();
		const parsed = z.string().trim().min(1).max(64).safeParse(formData.get('code'));
		if (!parsed.success) {
			return fail(400, { action: 'redeemCode', code: 'INVALID_CODE' as const });
		}

		try {
			const result = await redeemAccessCode(event.locals.user.id, parsed.data);
			return {
				action: 'redeemCode',
				success: true,
				days: result.days,
				accessExpiresAt: result.accessExpiresAt.toISOString()
			};
		} catch (error) {
			if (error instanceof InvalidRedemptionCodeError) {
				return fail(400, { action: 'redeemCode', code: 'INVALID_CODE' as const });
			}
			if (error instanceof CodeAlreadyRedeemedError) {
				return fail(409, { action: 'redeemCode', code: 'CODE_ALREADY_REDEEMED' as const });
			}
			console.error(
				JSON.stringify({
					message: 'Access code redemption failed',
					userId: event.locals.user.id,
					error: error instanceof Error ? error.message : String(error)
				})
			);
			return fail(500, { action: 'redeemCode', code: 'REDEMPTION_FAILED' as const });
		}
	},
	signOut: async (event) => {
		await getAuth().api.signOut({ headers: event.request.headers });
		return {};
	}
};
