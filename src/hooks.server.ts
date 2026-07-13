import { sequence } from '@sveltejs/kit/hooks';
import { building } from '$app/environment';
import { env } from '$env/dynamic/private';
import { getAuth } from '$lib/server/auth';
import { createDb } from '$lib/server/db';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import type { Handle } from '@sveltejs/kit';
import { getTextDirection } from '$lib/paraglide/runtime';
import { paraglideMiddleware } from '$lib/paraglide/server';

const handleParaglide: Handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, ({ request, locale }) => {
		event.request = request;

		return resolve(event, {
			transformPageChunk: ({ html }) =>
				html
					.replace('%paraglide.lang%', locale)
					.replace('%paraglide.dir%', getTextDirection(locale))
		});
	});

const handleBetterAuth: Handle = async ({ event, resolve }) => {
	const auth = getAuth();
	const session = await auth.api.getSession({ headers: event.request.headers });

	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user;
	}

	return svelteKitHandler({ event, resolve, auth, building });
};

const handleDatabase: Handle = async ({ event, resolve }) => {
	const hyperdrive = event.platform?.env.HYPERDRIVE;
	const connectionString = hyperdrive?.connectionString ?? env.DATABASE_URL;
	if (!connectionString) throw new Error('HYPERDRIVE is not configured and DATABASE_URL is not set.');

	const database = await createDb(connectionString);
	event.locals.db = database.db;

	try {
		return await resolve(event);
	} finally {
		if (!hyperdrive) await database.close();
	}
};

export const handle: Handle = sequence(handleParaglide, handleDatabase, handleBetterAuth);
