import { z } from 'zod';
import { locales, type Locale } from '$lib/paraglide/runtime';

export type ContentLanguage = Locale;

export const CONTENT_LANGUAGES = locales;
export const REQUIRED_CONTENT_LANGUAGES = [
	'zh-CN',
	'en'
] as const satisfies readonly ContentLanguage[];
export const contentLanguageSchema = z.enum(CONTENT_LANGUAGES);

export function contentLanguageFallbacks(language: ContentLanguage): readonly ContentLanguage[] {
	if (language === 'zh-TW') return ['zh-TW', 'zh-CN', 'en'];
	if (language === 'zh-CN') return ['zh-CN', 'en'];
	if (language === 'en') return ['en'];
	return [language, 'en'];
}
