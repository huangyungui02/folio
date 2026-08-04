import { z } from 'zod';
import { CONTENT_LANGUAGES, type ContentLanguage } from '$lib/content-language';

export const FOLIO_METADATA_OPEN_TAG = '<metadata>';
const FOLIO_METADATA_CLOSE_TAG = '</metadata>';

const metadataSchema = z.object({
	options: z.array(z.string().trim().min(1)),
	state: z.string().trim().min(1)
});

type FolioResponse = z.infer<typeof metadataSchema> & { content: string };
export type FolioOpening = FolioResponse & { raw: string };
type FolioOpenings = Partial<Record<ContentLanguage, string>>;

export function parseFolioResponse(raw: string): FolioResponse {
	const openTagIndex = raw.indexOf(FOLIO_METADATA_OPEN_TAG);
	if (openTagIndex < 0) throw new Error('Folio response metadata is missing');

	const metadataStart = openTagIndex + FOLIO_METADATA_OPEN_TAG.length;
	const closeTagIndex = raw.indexOf(FOLIO_METADATA_CLOSE_TAG, metadataStart);
	if (closeTagIndex < 0) throw new Error('Folio response metadata is not closed');
	if (raw.slice(closeTagIndex + FOLIO_METADATA_CLOSE_TAG.length).trim()) {
		throw new Error('Folio response has content after metadata');
	}

	const content = raw.slice(0, openTagIndex).trim();
	const metadata = raw.slice(metadataStart, closeTagIndex).trim();
	if (!content) throw new Error('Folio response content is blank');
	if (!metadata) throw new Error('Folio response metadata is blank');

	return { content, ...metadataSchema.parse(JSON.parse(metadata)) };
}

export function parseFolioOpenings(value: string | null): FolioOpenings {
	if (!value) return {};
	try {
		const parsed = JSON.parse(value) as Record<string, unknown>;
		return Object.fromEntries(
			CONTENT_LANGUAGES.flatMap((language) => {
				const opening = parsed?.[language];
				return typeof opening === 'string' && opening.trim() ? [[language, opening.trim()]] : [];
			})
		) as FolioOpenings;
	} catch {
		return {};
	}
}

export function serializeFolioOpenings(openings: FolioOpenings) {
	return Object.keys(openings).length ? JSON.stringify(openings) : null;
}

export function parseLocalizedFolioOpening(
	value: string | null,
	language: ContentLanguage
): FolioOpening | null {
	const raw = parseFolioOpenings(value)[language];
	if (!raw) return null;
	try {
		return { raw, ...parseFolioResponse(raw) };
	} catch {
		return null;
	}
}
