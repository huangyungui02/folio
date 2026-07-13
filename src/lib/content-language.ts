export const CONTENT_LANGUAGES = ['zh-Hans', 'en'] as const;

export type ContentLanguage = (typeof CONTENT_LANGUAGES)[number];

export function isContentLanguage(value: string): value is ContentLanguage {
	return (CONTENT_LANGUAGES as readonly string[]).includes(value);
}
