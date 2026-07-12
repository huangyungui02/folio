const MEDIA_BASE_URL = 'https://media.echoversa.com';
const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

const mediaTypes = {
	'image/jpeg': 'jpg',
	'image/png': 'png',
	'image/webp': 'webp'
} as const;

const mediaPrefixes = {
	avatar: 'soulers',
	cover: 'folios'
} as const;

type MediaKind = keyof typeof mediaPrefixes;
type ImageTransformValue = string | number | boolean;

export type ImageTransformOptions = Record<string, ImageTransformValue>;

function assertSafeMediaKey(key: string) {
	if (!/^\/(?:soulers|folios)\/[A-Za-z0-9-]+\/[A-Za-z0-9-]+\.(?:jpg|png|webp)$/.test(`/${key}`)) {
		throw new Error('Invalid media object key');
	}
}

function assertSafeEntityId(entityId: string) {
	if (!/^[A-Za-z0-9-]+$/.test(entityId)) {
		throw new Error('Invalid media entity ID');
	}
}

export function originalMediaUrl(key: string | null | undefined) {
	if (!key) return null;
	assertSafeMediaKey(key);
	return `${MEDIA_BASE_URL}/${key}`;
}

export function mediaTransformUrl(key: string | null | undefined, options: ImageTransformOptions) {
	const originalUrl = originalMediaUrl(key);
	if (!originalUrl) return null;

	const serializedOptions = Object.entries(options)
		.map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`)
		.join(',');

	if (!serializedOptions) {
		throw new Error('At least one image transformation option is required');
	}

	return `${MEDIA_BASE_URL}/cdn-cgi/image/${serializedOptions}/${originalUrl}`;
}

export async function uploadMedia(bucket: R2Bucket, kind: MediaKind, entityId: string, file: File) {
	const contentType = file.type.toLowerCase();
	const extension = mediaTypes[contentType as keyof typeof mediaTypes];

	if (!extension) {
		throw new Error('Only PNG, JPEG, and WebP images are supported');
	}
	if (file.size === 0) {
		throw new Error('The uploaded image is empty');
	}
	assertSafeEntityId(entityId);

	const key = `${mediaPrefixes[kind]}/${entityId}/${crypto.randomUUID()}.${extension}`;

	await bucket.put(key, file, {
		httpMetadata: {
			contentType,
			cacheControl: IMMUTABLE_CACHE_CONTROL
		}
	});

	return { key, originalUrl: originalMediaUrl(key) };
}

export async function deleteMedia(bucket: R2Bucket, key: string | null | undefined) {
	if (!key) return;
	assertSafeMediaKey(key);
	await bucket.delete(key);
}
