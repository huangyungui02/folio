import { fail, redirect } from '@sveltejs/kit';
import { APIError } from 'better-auth/api';
import type { Actions, PageServerLoad } from './$types';
import { localizeHref } from '$lib/paraglide/runtime';
import { getAuth } from '$lib/server/auth';

function safeRedirectTo(value: string | null, fallback: string) {
	if (value?.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return value;
	return fallback;
}

export const load: PageServerLoad = ({ locals, url }) => {
	const redirectTo = safeRedirectTo(url.searchParams.get('redirectTo'), localizeHref('/'));
	if (locals.user) redirect(303, redirectTo);
	return { redirectTo, mode: url.searchParams.get('mode') === 'register' ? 'register' : 'sign-in' };
};

export const actions: Actions = {
	signIn: async (event) => {
		const data = await event.request.formData();
		const email = String(data.get('email') ?? '').trim();
		const password = String(data.get('password') ?? '');
		const redirectTo = safeRedirectTo(String(data.get('redirectTo') ?? ''), localizeHref('/'));
		try {
			await getAuth().api.signInEmail({ body: { email, password, callbackURL: redirectTo } });
		} catch (error) {
			return fail(error instanceof APIError ? 400 : 500, {
				action: 'signIn',
				message:
					error instanceof APIError ? error.message || 'Unable to sign in.' : 'Unable to sign in.'
			});
		}
		redirect(303, redirectTo);
	},

	signUp: async (event) => {
		const data = await event.request.formData();
		const name = String(data.get('name') ?? '').trim();
		const email = String(data.get('email') ?? '').trim();
		const password = String(data.get('password') ?? '');
		const redirectTo = safeRedirectTo(String(data.get('redirectTo') ?? ''), localizeHref('/'));
		try {
			await getAuth().api.signUpEmail({ body: { name, email, password, callbackURL: redirectTo } });
		} catch (error) {
			return fail(error instanceof APIError ? 400 : 500, {
				action: 'signUp',
				message:
					error instanceof APIError
						? error.message || 'Unable to create the account.'
						: 'Unable to create the account.'
			});
		}
		redirect(303, redirectTo);
	}
};
