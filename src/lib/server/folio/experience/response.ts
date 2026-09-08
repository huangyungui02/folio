import { z } from 'zod';

export const FOLIO_METADATA_OPEN_TAG = '<metadata>';
const FOLIO_METADATA_CLOSE_TAG = '</metadata>';

const metadataSchema = z.object({
	options: z.array(z.string().trim().min(1)),
	state: z.string().trim().min(1)
});

type FolioResponse = z.infer<typeof metadataSchema> & { content: string };

export function createFolioResponseStreamFilter() {
	let buffer = '';
	let done = false;
	return {
		push(chunk: string) {
			if (done) return '';
			buffer += chunk;
			const index = buffer.indexOf(FOLIO_METADATA_OPEN_TAG);
			if (index >= 0) {
				done = true;
				return buffer.slice(0, index);
			}
			if (buffer.length < FOLIO_METADATA_OPEN_TAG.length) return '';
			const visible = buffer.slice(0, 1 - FOLIO_METADATA_OPEN_TAG.length);
			buffer = buffer.slice(1 - FOLIO_METADATA_OPEN_TAG.length);
			return visible;
		},
		finish: () => (done ? '' : buffer)
	};
}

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
