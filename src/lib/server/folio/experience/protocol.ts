const OPTIONS_OPEN = '<options>';
const OPTIONS_CLOSE = '</options>';
const END_MARKER = '<end>';
const optionPattern = /<opt>(.*?)<\/opt>/gis;

export type FolioResponseMetadata = {
	options: string[];
	ended: boolean;
};

const continuingWithoutOptions = (): FolioResponseMetadata => ({ options: [], ended: false });

export function parseFolioResponseMetadata(rawContent: string): FolioResponseMetadata {
	const lower = rawContent.toLowerCase();
	const endIndex = lower.lastIndexOf(END_MARKER);
	if (endIndex >= 0) {
		return rawContent.slice(0, endIndex).trim() &&
			!rawContent.slice(endIndex + END_MARKER.length).trim()
			? { options: [], ended: true }
			: continuingWithoutOptions();
	}

	const openIndex = lower.lastIndexOf(OPTIONS_OPEN);
	if (openIndex < 0 || !rawContent.slice(0, openIndex).trim()) return continuingWithoutOptions();

	const closeIndex = lower.indexOf(OPTIONS_CLOSE, openIndex + OPTIONS_OPEN.length);
	if (closeIndex < 0 || rawContent.slice(closeIndex + OPTIONS_CLOSE.length).trim()) {
		return continuingWithoutOptions();
	}

	const options = [
		...rawContent.slice(openIndex, closeIndex + OPTIONS_CLOSE.length).matchAll(optionPattern)
	].map((match) => match[1].trim());
	return options.length === 3 && options.every(Boolean)
		? { options, ended: false }
		: continuingWithoutOptions();
}
