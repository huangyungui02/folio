import type { ContentLanguage } from '$lib/content-language';

const supportedLocales: ContentLanguage[] = ['en', 'zh-Hans'];
const localeCookiePattern = /(?:^|;\s*)PARAGLIDE_LOCALE=([^;]*)/;

export function detectInitialLocale(request?: Request): ContentLanguage | undefined {
	if (!request) return undefined;

	const cookieLocale = request.headers.get('cookie')?.match(localeCookiePattern)?.[1];
	if (supportedLocales.includes(cookieLocale as ContentLanguage)) return undefined;

	const pathLocale = new URL(request.url).pathname.split('/').filter(Boolean)[0];
	const localizedPath = supportedLocales.find(
		(locale) => locale.toLowerCase() === pathLocale?.toLowerCase()
	);
	if (localizedPath) return localizedPath;

	const acceptLanguage = request.headers.get('accept-language');
	if (!acceptLanguage) return 'en';

	const preferences = acceptLanguage
		.split(',')
		.map((entry, index) => {
			const [tag = '', ...parameters] = entry.trim().split(';');
			const quality = Number(
				parameters
					.find((parameter) => parameter.trim().startsWith('q='))
					?.trim()
					.slice(2) ?? 1
			);

			return { tag, quality: Number.isFinite(quality) ? quality : 0, index };
		})
		.filter(({ quality }) => quality > 0)
		.sort((a, b) => b.quality - a.quality || a.index - b.index);

	for (const { tag } of preferences) {
		try {
			const language = new Intl.Locale(tag).language;
			if (language === 'zh') return 'zh-Hans';
			if (language === 'en') return 'en';
		} catch {
			// Ignore wildcards and malformed language tags.
		}
	}

	return 'en';
}
