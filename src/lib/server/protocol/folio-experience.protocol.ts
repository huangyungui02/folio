import { z } from 'zod';

const OPTIONS_OPEN = '<options>';
const OPTIONS_CLOSE = '</options>';
const END_MARKER = '<end>';
const optionPattern = /<opt>(.*?)<\/opt>/gis;
const endedResponseSchema = z.object({
	body: z.string().min(1),
	options: z.array(z.string()).length(0),
	ended: z.literal(true)
});
const continuedResponseSchema = z.object({
	body: z.string().min(1),
	options: z.array(z.string().min(1)).length(3),
	ended: z.literal(false)
});

export type FolioResponse = {
	body: string;
	options: string[];
	ended: boolean;
};

export class FolioStreamParser {
	private readonly rawChunks: string[] = [];
	private readonly visibleChunks: string[] = [];
	private pending = '';
	private reachedMarker = false;

	push(delta: string) {
		this.rawChunks.push(delta);
		this.pending += delta;
		if (this.reachedMarker) return '';

		const lower = this.pending.toLowerCase();
		const markerIndexes = [lower.indexOf(OPTIONS_OPEN), lower.indexOf(END_MARKER)].filter(
			(index) => index >= 0
		);
		const markerIndex = markerIndexes.length ? Math.min(...markerIndexes) : -1;

		if (markerIndex >= 0) {
			const visible = this.pending.slice(0, markerIndex);
			this.pending = this.pending.slice(markerIndex);
			this.reachedMarker = true;
			this.visibleChunks.push(visible);
			return visible;
		}

		const holdLength = Math.max(OPTIONS_OPEN.length, END_MARKER.length) - 1;
		if (this.pending.length <= holdLength) return '';

		const visible = this.pending.slice(0, -holdLength);
		this.pending = this.pending.slice(-holdLength);
		this.visibleChunks.push(visible);
		return visible;
	}

	rawContent() {
		return this.rawChunks.join('').trim();
	}

	visibleContent() {
		return this.visibleChunks.join('').trim();
	}
}

export function parseFolioResponse(rawContent: string): FolioResponse {
	const content = rawContent.trim();
	if (!content) throw new Error('Empty Folio response');

	const endIndex = content.toLowerCase().lastIndexOf(END_MARKER);
	if (endIndex >= 0) {
		const body = content.slice(0, endIndex).trim();
		if (content.slice(endIndex + END_MARKER.length).trim()) {
			throw new Error('Invalid Folio end marker');
		}
		return endedResponseSchema.parse({ body, options: [], ended: true });
	}

	const lower = content.toLowerCase();
	const openIndex = lower.lastIndexOf(OPTIONS_OPEN);
	const closeIndex = lower.indexOf(OPTIONS_CLOSE, openIndex + OPTIONS_OPEN.length);
	if (openIndex < 0 || closeIndex < 0 || content.slice(closeIndex + OPTIONS_CLOSE.length).trim()) {
		throw new Error('Invalid Folio options block');
	}

	const body = content.slice(0, openIndex).trim();
	const options = [
		...content.slice(openIndex, closeIndex + OPTIONS_CLOSE.length).matchAll(optionPattern)
	].map((match) => match[1].trim());
	return continuedResponseSchema.parse({ body, options, ended: false });
}
