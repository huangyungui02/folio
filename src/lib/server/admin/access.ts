import { redirect } from '@sveltejs/kit';
import type { AuthSession } from '$lib/server/auth';

export function requireAdmin(user: AuthSession['user'] | undefined) {
	if (user?.role !== 'admin') {
		redirect(303, '/');
	}

	return user;
}
