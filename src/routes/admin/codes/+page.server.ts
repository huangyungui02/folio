import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { m } from '$lib/paraglide/messages';
import { generateAccessCode } from '$lib/server/access/service';
import type { Actions } from './$types';

const daysSchema = z.coerce.number().int().min(1).max(365);

export const actions: Actions = {
	generateCode: async (event) => {
		const formData = await event.request.formData();
		const days = daysSchema.safeParse(formData.get('days'));
		if (!days.success) {
			return fail(400, { action: 'generateCode', message: m.admin_days_invalid() });
		}

		try {
			const result = await generateAccessCode(days.data);
			return {
				action: 'generateCode',
				success: true,
				code: result.code,
				days: result.days,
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
