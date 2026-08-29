import { dev } from '$app/environment';
import { productionMediaUrl, storedMediaKey } from '$lib/server/media';
import type { RequestHandler } from './$types';

function parseRange(value: string | null): R2Range | undefined {
	const match = value?.match(/^bytes=(\d*)-(\d*)$/);
	if (!match) return undefined;

	const [, startValue, endValue] = match;
	if (startValue) {
		const offset = Number(startValue);
		if (!Number.isSafeInteger(offset)) return undefined;
		if (!endValue) return { offset };

		const end = Number(endValue);
		if (!Number.isSafeInteger(end) || end < offset) return undefined;
		return { offset, length: end - offset + 1 };
	}

	const suffix = Number(endValue);
	return Number.isSafeInteger(suffix) && suffix > 0 ? { suffix } : undefined;
}

export const GET: RequestHandler = async ({ params, platform, request }) => {
	if (!dev) return new Response('Not found', { status: 404 });

	const key = storedMediaKey(params.key);
	if (!key) return new Response('Not found', { status: 404 });

	const bucket = platform?.env.MEDIA_BUCKET;
	if (!bucket) return new Response('Media storage is unavailable', { status: 503 });

	const range = parseRange(request.headers.get('range'));
	const object = range ? await bucket.get(key, { range }) : await bucket.get(key);
	if (!object) return Response.redirect(productionMediaUrl(key), 302);

	const headers = new Headers();
	if (object.httpMetadata?.contentType)
		headers.set('content-type', object.httpMetadata.contentType);
	if (object.httpMetadata?.cacheControl)
		headers.set('cache-control', object.httpMetadata.cacheControl);
	headers.set('accept-ranges', 'bytes');

	if (range && object.range) {
		const offset =
			'suffix' in object.range ? object.size - object.range.suffix : (object.range.offset ?? 0);
		const length =
			'suffix' in object.range
				? object.range.suffix
				: (object.range.length ?? object.size - offset);
		headers.set('content-length', String(length));
		headers.set('content-range', `bytes ${offset}-${offset + length - 1}/${object.size}`);
		return new Response(object.body, { status: 206, headers });
	}

	headers.set('content-length', String(object.size));
	return new Response(object.body, { headers });
};
