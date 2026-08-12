import { sequence } from '@sveltejs/kit/hooks';
import { building, dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { getAuth } from '$lib/server/auth';
import { createRequestDb, getLocalDb } from '$lib/server/db';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { redirect, type Handle } from '@sveltejs/kit';
import {
	cookieMaxAge,
	cookieName,
	defineCustomServerStrategy,
	getTextDirection
} from '$lib/paraglide/runtime';
import { paraglideMiddleware } from '$lib/paraglide/server';
import { detectInitialLocale } from '$lib/server/i18n/request-locale';

defineCustomServerStrategy('custom-browser-language', {
	getLocale: detectInitialLocale
});

const handleParaglide: Handle = async ({ event, resolve }) => {
	const initialLocale = detectInitialLocale(event.request);
	const response = await paraglideMiddleware(event.request, ({ request, locale }) => {
		event.request = request;

		return resolve(event, {
			transformPageChunk: ({ html }) =>
				html
					.replace('%paraglide.lang%', locale)
					.replace('%paraglide.dir%', getTextDirection(locale))
		});
	});

	if (initialLocale) {
		response.headers.append(
			'Set-Cookie',
			`${cookieName}=${initialLocale}; Path=/; Max-Age=${cookieMaxAge}; SameSite=Lax`
		);
		response.headers.append('Vary', 'Accept-Language');
	}

	return response;
};

const handleBetterAuth: Handle = async ({ event, resolve }) => {
	const auth = getAuth();
	const session = await auth.api.getSession({ headers: event.request.headers });

	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user;
	}

	return svelteKitHandler({ event, resolve, auth, building });
};

const handleAdmin: Handle = ({ event, resolve }) => {
	const isAdminRoute = event.url.pathname === '/admin' || event.url.pathname.startsWith('/admin/');
	if (isAdminRoute && event.locals.user?.role !== 'admin') redirect(303, '/');
	return resolve(event);
};

const handleDatabase: Handle = async ({ event, resolve }) => {
	if (dev) {
		if (!env.DATABASE_URL) throw new Error('DATABASE_URL is not set for local development.');
		event.locals.db = getLocalDb(env.DATABASE_URL);
	} else {
		event.locals.db = await createRequestDb(event.platform!.env.HYPERDRIVE.connectionString);
	}

	return resolve(event);
};

export const handle: Handle = sequence(
	handleParaglide,
	handleDatabase,
	handleBetterAuth,
	handleAdmin
);
