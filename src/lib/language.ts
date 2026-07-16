import type { Locale } from '$lib/paraglide/runtime';
import type { ContentLanguage } from '$lib/content-language';

export const localeNames: Record<Locale, string> = {
	en: 'English',
	'zh-Hans': '简体中文',
	'zh-Hant': '繁體中文',
	ja: '日本語',
	ko: '한국어',
	de: 'Deutsch',
	fr: 'Français'
};

export function toContentLanguage(locale: Locale): ContentLanguage {
	return locale === 'zh-Hans' || locale === 'zh-Hant' ? 'zh-Hans' : 'en';
}
