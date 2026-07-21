const METADATA_MARKER = '<metadata>';
const optionPattern = /<opt>(.*?)<\/opt>/gis;
const metadataPattern =
	/^<metadata>\s*<options>(.*?)<\/options>\s*<state>(.*?)<\/state>\s*<\/metadata>\s*$/is;

export function parseFolioResponseOptions(rawContent: string): string[] {
	const metadataIndex = rawContent.toLowerCase().lastIndexOf(METADATA_MARKER);
	if (metadataIndex < 0 || !rawContent.slice(0, metadataIndex).trim()) return [];
	const metadataMatch = rawContent.slice(metadataIndex).match(metadataPattern);
	if (!metadataMatch || !metadataMatch[2].trim()) return [];

	const options = [...metadataMatch[1].matchAll(optionPattern)].map((match) => match[1].trim());
	return options.length === 3 && options.every(Boolean) ? options : [];
}
