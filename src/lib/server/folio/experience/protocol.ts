const METADATA_MARKER = '<metadata>';
const optionPattern = /<opt>(.*?)<\/opt>/gis;
const metadataPattern =
	/^<metadata>\s*<options>(.*?)<\/options>\s*<state>(.*?)<\/state>\s*<\/metadata>\s*$/is;

export type FolioResponseMetadata = {
	options: string[];
	ended: boolean;
};

const continuingWithoutOptions = (): FolioResponseMetadata => ({
	options: [],
	ended: false
});

export function parseFolioResponseMetadata(rawContent: string): FolioResponseMetadata {
	const metadataIndex = rawContent.toLowerCase().lastIndexOf(METADATA_MARKER);
	if (metadataIndex < 0) return { options: [], ended: true };
	if (!rawContent.slice(0, metadataIndex).trim()) return continuingWithoutOptions();
	const metadataMatch = rawContent.slice(metadataIndex).match(metadataPattern);
	if (!metadataMatch || !metadataMatch[2].trim()) return continuingWithoutOptions();

	const options = [...metadataMatch[1].matchAll(optionPattern)].map((match) => match[1].trim());
	return options.length === 3 && options.every(Boolean)
		? { options, ended: false }
		: continuingWithoutOptions();
}
