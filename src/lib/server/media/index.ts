import { z } from 'zod';

const MEDIA_BASE_URL = 'https://media.echoversa.com';
const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

const imageTypes = {
	'image/jpeg': 'jpg',
	'image/png': 'png',
	'image/webp': 'webp'
} as const;

const audioTypes = {
	'audio/mpeg': 'mp3',
	'audio/mp3': 'mp3',
	'audio/mp4': 'm4a',
	'audio/x-m4a': 'm4a',
	'audio/ogg': 'ogg',
	'audio/wav': 'wav',
	'audio/x-wav': 'wav',
	'audio/webm': 'webm'
} as const;

const mediaKinds = {
	avatar: { prefix: 'soulers', types: imageTypes },
	userAvatar: { prefix: 'users', types: imageTypes },
	cover: { prefix: 'folios', types: imageTypes },
	background: { prefix: 'folios', types: imageTypes },
	bgm: { prefix: 'folios', types: audioTypes }
} as const;

type MediaKind = keyof typeof mediaKinds;
const mediaKeySchema = z
	.string()
	.regex(
		/^(?:soulers|folios|users)\/[A-Za-z0-9-]+\/[A-Za-z0-9-]+\.(?:jpg|png|webp|mp3|m4a|ogg|wav|webm)$/
	);
const uploadSchema = z.object({
	file: z.instanceof(File).refine((file) => file.size > 0, 'The uploaded file is empty')
});

export function originalMediaUrl(key: string | null | undefined) {
	if (!key) return null;
	return `${MEDIA_BASE_URL}/${mediaKeySchema.parse(key)}`;
}

export function storedMediaKey(value: string | null | undefined) {
	const parsed = mediaKeySchema.safeParse(value);
	return parsed.success ? parsed.data : null;
}

export function userAvatarUrl(value: string | null | undefined) {
	if (!value) return null;
	const key = storedMediaKey(value);
	if (key) return `${MEDIA_BASE_URL}/${key}`;
	if (!URL.canParse(value)) return null;
	const url = new URL(value);
	return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
}

export async function uploadMedia(bucket: R2Bucket, kind: MediaKind, entityId: string, file: File) {
	const upload = uploadSchema.parse({ file });
	const contentType = upload.file.type.toLowerCase();
	const definition = mediaKinds[kind];
	const extension = definition.types[contentType as keyof typeof definition.types];

	if (!extension) {
		throw new Error(
			kind === 'bgm'
				? 'Only MP3, M4A, OGG, WAV, and WebM audio files are supported'
				: 'Only PNG, JPEG, and WebP images are supported'
		);
	}
	const key = `${definition.prefix}/${entityId}/${crypto.randomUUID()}.${extension}`;

	await bucket.put(key, upload.file, {
		httpMetadata: {
			contentType,
			cacheControl: IMMUTABLE_CACHE_CONTROL
		}
	});

	return { key };
}

export async function deleteMedia(bucket: R2Bucket, key: string | null | undefined) {
	if (!key) return;
	await bucket.delete(mediaKeySchema.parse(key));
}
