import { error, redirect } from '@sveltejs/kit';
import type { auth } from '$lib/server/auth';

export function requireAdmin(user: typeof auth.$Infer.Session.user | undefined) {
	if (!user) {
		redirect(303, '/login?redirectTo=/admin');
	}

	if (user.role !== 'admin') {
		error(403, 'You do not have permission to manage Folio content.');
	}

	return user;
}
