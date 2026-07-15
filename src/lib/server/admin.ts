import { error, redirect } from '@sveltejs/kit';
import type { auth } from '$lib/server/auth';

export function requireAdmin(user: typeof auth.$Infer.Session.user | undefined) {
	if (!user) {
		redirect(303, '/?auth=sign-in&redirectTo=%2Fadmin');
	}

	if (user.role !== 'admin') {
		error(403, '你没有管理 Folio 内容的权限。');
	}

	return user;
}
