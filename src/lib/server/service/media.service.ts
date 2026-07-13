import { z } from 'zod';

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
const mediaKeySchema = z
	.string()
	.regex(/^(?:soulers|folios)\/[A-Za-z0-9-]+\/[A-Za-z0-9-]+\.(?:jpg|png|webp)$/);
const uploadSchema = z.object({
	file: z.instanceof(File).refine((file) => file.size > 0, 'The uploaded image is empty')
});

export function originalMediaUrl(key: string | null | undefined) {
	if (!key) return null;
	return `${MEDIA_BASE_URL}/${mediaKeySchema.parse(key)}`;
}

export async function uploadMedia(bucket: R2Bucket, kind: MediaKind, entityId: string, file: File) {
	const upload = uploadSchema.parse({ file });
	const contentType = upload.file.type.toLowerCase();
	const extension = mediaTypes[contentType as keyof typeof mediaTypes];

	if (!extension) {
		throw new Error('Only PNG, JPEG, and WebP images are supported');
	}
	const key = `${mediaPrefixes[kind]}/${entityId}/${crypto.randomUUID()}.${extension}`;

	await bucket.put(key, upload.file, {
		httpMetadata: {
			contentType,
			cacheControl: IMMUTABLE_CACHE_CONTROL
		}
	});

	return { key, originalUrl: originalMediaUrl(key) };
}

export async function deleteMedia(bucket: R2Bucket, key: string | null | undefined) {
	if (!key) return;
	await bucket.delete(mediaKeySchema.parse(key));
}
