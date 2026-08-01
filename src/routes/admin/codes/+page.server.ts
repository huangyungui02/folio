import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { requireAdmin } from '$lib/server/admin/access';
import { generateAccessCode } from '$lib/server/access/service';
import type { Actions, PageServerLoad } from './$types';

const daysSchema = z.coerce.number().int().min(1).max(365);

export const load: PageServerLoad = ({ locals }) => {
	requireAdmin(locals.user);
	return {};
};

export const actions: Actions = {
	generateCode: async (event) => {
		requireAdmin(event.locals.user);
		const formData = await event.request.formData();
		const days = daysSchema.safeParse(formData.get('days'));
		if (!days.success) {
			return fail(400, { action: 'generateCode', message: '请输入 1 到 365 之间的整数天数。' });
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
			return fail(500, { action: 'generateCode', message: '兑换码生成失败，请检查服务端配置。' });
		}
	}
};
