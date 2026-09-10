import { z } from 'zod';

const MEDIA_BASE_URL = 'https://media.echoversa.com';
export const MAX_MEDIA_BYTES = 5 * 1024 * 1024;

const mediaKeySchema = z
	.string()
	.regex(
		/^(?:soulers|folios|users)\/[A-Za-z0-9-]+\/[A-Za-z0-9-]+\.(?:jpg|png|webp|mp3|m4a|ogg|wav|webm)$/
	);

export function productionMediaUrl(key: string) {
	return `${MEDIA_BASE_URL}/${mediaKeySchema.parse(key)}`;
}

export function storedMediaKey(value: string | null | undefined) {
	const parsed = mediaKeySchema.safeParse(value);
	return parsed.success ? parsed.data : null;
}

export function parseMediaKey(value: string) {
	return mediaKeySchema.parse(value);
}
