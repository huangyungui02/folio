import sveltekitWorker from 'sveltekit-worker';
import { handleQueue } from './src/lib/server/folio/submission/pre-review';

export default {
	fetch(request, env, ctx) {
		return sveltekitWorker.fetch(request, env, ctx);
	},
	queue(batch, env) {
		return handleQueue(batch, env);
	}
} satisfies ExportedHandler<Env, unknown>;
