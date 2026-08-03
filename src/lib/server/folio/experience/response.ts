import { z } from 'zod';
import { CONTENT_LANGUAGES, type ContentLanguage } from '$lib/content-language';

export const FOLIO_RESPONSE_SEPARATOR = '---FOLIO_METADATA---';

const metadataSchema = z.object({
	options: z.array(z.string().trim().min(1)),
	state: z.string().trim().min(1)
});

type FolioResponse = z.infer<typeof metadataSchema> & { content: string };
export type FolioOpening = FolioResponse & { raw: string };
type FolioOpenings = Partial<Record<ContentLanguage, string>>;

export function parseFolioResponse(raw: string): FolioResponse {
	const separatorIndex = raw.indexOf(FOLIO_RESPONSE_SEPARATOR);
	if (separatorIndex < 0) throw new Error('Folio response metadata is missing');

	const content = raw.slice(0, separatorIndex).trim();
	const metadata = raw.slice(separatorIndex + FOLIO_RESPONSE_SEPARATOR.length).trim();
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
