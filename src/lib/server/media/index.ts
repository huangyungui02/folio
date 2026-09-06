import { m } from '$lib/paraglide/messages';
import { z } from 'zod';
import { dev } from '$app/environment';

const MEDIA_BASE_URL = 'https://media.echoversa.com';
const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';
export const MAX_MEDIA_BYTES = 5 * 1024 * 1024;

export class MediaValidationError extends Error {}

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
	file: z
		.instanceof(File)
		.refine((file) => file.size > 0, { error: () => m.submission_media_empty() })
});

function matches(bytes: Uint8Array, signature: number[], offset = 0) {
	return signature.every((byte, index) => bytes[offset + index] === byte);
}

async function hasExpectedSignature(file: File, contentType: string) {
	const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
	if (contentType === 'image/jpeg') return matches(bytes, [0xff, 0xd8, 0xff]);
	if (contentType === 'image/png')
		return matches(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
	if (contentType === 'image/webp')
		return matches(bytes, [0x52, 0x49, 0x46, 0x46]) && matches(bytes, [0x57, 0x45, 0x42, 0x50], 8);
	if (contentType === 'audio/ogg') return matches(bytes, [0x4f, 0x67, 0x67, 0x53]);
	if (contentType === 'audio/wav' || contentType === 'audio/x-wav')
		return matches(bytes, [0x52, 0x49, 0x46, 0x46]) && matches(bytes, [0x57, 0x41, 0x56, 0x45], 8);
	if (contentType === 'audio/webm') return matches(bytes, [0x1a, 0x45, 0xdf, 0xa3]);
	if (contentType === 'audio/mp4' || contentType === 'audio/x-m4a')
		return matches(bytes, [0x66, 0x74, 0x79, 0x70], 4);
	if (contentType === 'audio/mpeg' || contentType === 'audio/mp3') {
		return (
			matches(bytes, [0x49, 0x44, 0x33]) ||
			(bytes[0] === 0xff && bytes[1] !== undefined && (bytes[1] & 0xe0) === 0xe0)
		);
	}
	return false;
}

export function originalMediaUrl(key: string | null | undefined) {
	if (!key) return null;
	const parsedKey = mediaKeySchema.parse(key);
	return dev ? `/media/${parsedKey}` : productionMediaUrl(parsedKey);
}

export function productionMediaUrl(key: string) {
	return `${MEDIA_BASE_URL}/${mediaKeySchema.parse(key)}`;
}

export function storedMediaKey(value: string | null | undefined) {
	const parsed = mediaKeySchema.safeParse(value);
	return parsed.success ? parsed.data : null;
}

export function userAvatarUrl(value: string | null | undefined) {
	if (!value) return null;
	const key = storedMediaKey(value);
	if (key) return originalMediaUrl(key);
	if (!URL.canParse(value)) return null;
	const url = new URL(value);
	return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
}

export async function uploadMedia(bucket: R2Bucket, kind: MediaKind, entityId: string, file: File) {
	const parsed = uploadSchema.safeParse({ file });
	if (!parsed.success) {
		throw new MediaValidationError(parsed.error.issues[0]?.message ?? m.submission_media_invalid());
	}
	const upload = parsed.data;
	if (
		(kind === 'cover' || kind === 'background' || kind === 'bgm') &&
		upload.file.size >= MAX_MEDIA_BYTES
	) {
		throw new MediaValidationError(m.submission_media_size());
	}
	const contentType = upload.file.type.toLowerCase();
	const definition = mediaKinds[kind];
	const extension = definition.types[contentType as keyof typeof definition.types];

	if (!extension) {
		throw new MediaValidationError(
			kind === 'bgm' ? m.submission_media_audio() : m.submission_media_image()
		);
	}
	if (!(await hasExpectedSignature(upload.file, contentType))) {
		throw new MediaValidationError(m.submission_media_mismatch());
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
