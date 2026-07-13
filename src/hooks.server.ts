import { sequence } from '@sveltejs/kit/hooks';
import { building, dev } from '$app/environment';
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
	const hyperdrive = event.platform!.env.HYPERDRIVE;
	const database = await createDb(hyperdrive.connectionString);
	event.locals.db = database.db;
	const shouldClose = dev || !hyperdrive;
	const close = () =>
		database.close().catch((error) => console.error('Failed to close database connection', error));

	try {
		const response = await resolve(event);
		if (!shouldClose) return response;
		if (!response.body) {
			await close();
			return response;
		}

		const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
		void response.body.pipeTo(writable).then(close, close);
		return new Response(readable, response);
	} catch (error) {
		if (shouldClose) await close();
		throw error;
	}
};

export const handle: Handle = sequence(handleParaglide, handleDatabase, handleBetterAuth);
