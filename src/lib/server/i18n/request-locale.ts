import { locales, type Locale } from '$lib/paraglide/runtime';

const localeCookiePattern = /(?:^|;\s*)PARAGLIDE_LOCALE=([^;]*)/;

export function detectInitialLocale(request?: Request): Locale | undefined {
	if (!request) return undefined;

	const cookieLocale = request.headers.get('cookie')?.match(localeCookiePattern)?.[1];
	if (locales.includes(cookieLocale as Locale)) return undefined;

	const pathLocale = new URL(request.url).pathname.split('/').filter(Boolean)[0];
	const localizedPath = locales.find(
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
			const locale = new Intl.Locale(tag);
			const language = locale.language;
			if (language === 'zh') {
				const traditionalRegions = ['HK', 'MO', 'TW'];
				return locale.script === 'Hant' || traditionalRegions.includes(locale.region ?? '')
					? 'zh-Hant'
					: 'zh-Hans';
			}
			if (locales.includes(language as Locale)) return language as Locale;
		} catch {
			// Ignore wildcards and malformed language tags.
		}
	}

	return 'en';
}
