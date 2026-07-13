import type { getAuth } from '$lib/server/auth';
import type { Database } from '$lib/server/db';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface Platform {
			env: Env;
			ctx: ExecutionContext;
			caches: CacheStorage;
			cf?: IncomingRequestCfProperties;
		}

		interface Locals {
			db?: Database;
			user?: ReturnType<typeof getAuth>.$Infer.Session.user;
			session?: ReturnType<typeof getAuth>.$Infer.Session.session;
		}

		// interface Error {}
		// interface PageData {}
		// interface PageState {}
	}
}

export {};
