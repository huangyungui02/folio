import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { m } from '$lib/paraglide/messages';
import { generateCreditsCode } from '$lib/server/credits/service';
import type { Actions } from './$types';

const creditsSchema = z.coerce.number().int().min(1).max(511);

export const actions: Actions = {
	generateCode: async (event) => {
		const formData = await event.request.formData();
		const credits = creditsSchema.safeParse(formData.get('credits'));
		if (!credits.success) {
			return fail(400, { action: 'generateCode', message: m.admin_credits_invalid() });
		}

		try {
			const result = await generateCreditsCode(credits.data);
			return {
				action: 'generateCode',
				success: true,
				code: result.code,
				credits: result.credits,
				issuedAt: result.issuedAt.toISOString()
			};
		} catch (error) {
			console.error(
				JSON.stringify({
					message: 'Access code generation failed',
					error: error instanceof Error ? error.message : String(error)
				})
			);
			return fail(500, { action: 'generateCode', message: m.admin_code_config_error() });
		}
	}
};
