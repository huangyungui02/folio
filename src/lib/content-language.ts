import { z } from 'zod';
import { locales, type Locale } from '$lib/paraglide/runtime';

export type ContentLanguage = Locale;

export const CONTENT_LANGUAGES = locales;
export const REQUIRED_CONTENT_LANGUAGES = [
	'zh-Hans',
	'en'
] as const satisfies readonly ContentLanguage[];
export const contentLanguageSchema = z.enum(CONTENT_LANGUAGES);

export function contentLanguageFallbacks(language: ContentLanguage): readonly ContentLanguage[] {
	if (language === 'zh-Hant') return ['zh-Hant', 'zh-Hans', 'en'];
	if (language === 'zh-Hans') return ['zh-Hans', 'en'];
	if (language === 'en') return ['en'];
	return [language, 'en'];
}
