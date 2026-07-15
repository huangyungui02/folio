import { redirect } from '@sveltejs/kit';
import type { getAuth } from '$lib/server/auth';

type AuthUser = ReturnType<typeof getAuth>['$Infer']['Session']['user'];

export function requireAdmin(user: AuthUser | undefined) {
	if (user?.role !== 'admin') {
		redirect(303, '/');
	}

	return user;
}
