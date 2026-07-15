import { fail } from '@sveltejs/kit';
import { APIError } from 'better-auth/api';
import { getLocale } from '$lib/paraglide/runtime';
import { getAuth } from '$lib/server/auth';
import { getPublicHome } from '$lib/server/service/folio.service';
import type { Actions, PageServerLoad } from './$types';

function safeRedirectTo(value: FormDataEntryValue | null) {
	if (
		typeof value === 'string' &&
		value.startsWith('/') &&
		!value.startsWith('//') &&
		!value.includes('\\')
	) {
		return value;
	}
	return '';
}

export const load: PageServerLoad = async () => {
	const locale = getLocale();
	return {
		content: await getPublicHome(locale)
	};
};

export const actions: Actions = {
	signOut: async (event) => {
		await getAuth().api.signOut({ headers: event.request.headers });
		return {};
	},

	signIn: async (event) => {
		const data = await event.request.formData();
		const email = String(data.get('email') ?? '').trim();
		const password = String(data.get('password') ?? '');
		const redirectTo = safeRedirectTo(data.get('redirectTo'));

		try {
			await getAuth().api.signInEmail({ body: { email, password } });
			return { action: 'signIn' as const, redirectTo };
		} catch (error) {
			return fail(error instanceof APIError ? 400 : 500, {
				action: 'signIn' as const,
				message:
					error instanceof APIError ? error.message || 'Unable to sign in.' : 'Unable to sign in.'
			});
		}
	},

	signUp: async (event) => {
		const data = await event.request.formData();
		const name = String(data.get('name') ?? '').trim();
		const email = String(data.get('email') ?? '').trim();
		const password = String(data.get('password') ?? '');
		const redirectTo = safeRedirectTo(data.get('redirectTo'));

		try {
			await getAuth().api.signUpEmail({ body: { name, email, password } });
			return { action: 'signUp' as const, redirectTo };
		} catch (error) {
			return fail(error instanceof APIError ? 400 : 500, {
				action: 'signUp' as const,
				message:
					error instanceof APIError
						? error.message || 'Unable to create the account.'
						: 'Unable to create the account.'
			});
		}
	}
};
