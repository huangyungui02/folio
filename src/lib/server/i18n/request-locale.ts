import { locales, type Locale } from '$lib/paraglide/runtime';

const localeCookiePattern = /(?:^|;\s*)PARAGLIDE_LOCALE=([^;]*)/;
const languageNames = new Intl.DisplayNames(['en'], { type: 'language', fallback: 'none' });
const legacyLocales: Partial<Record<string, Locale>> = {
	'zh-hans': 'zh-CN',
	'zh-hant': 'zh-TW'
};

type LocaleRedirect = {
	location: string;
	locale: Locale;
	permanent: boolean;
};

function firstPathSegment(url: URL) {
	return url.pathname.split('/').filter(Boolean)[0];
}

function replaceFirstPathSegment(url: URL, replacement?: string) {
	const segments = url.pathname.split('/').filter(Boolean);
	segments.shift();
	if (replacement) segments.unshift(replacement);
	return `/${segments.join('/')}${url.search}`;
}

function isLanguageTag(value: string) {
	try {
		return languageNames.of(new Intl.Locale(value).language) !== undefined;
	} catch {
		return false;
	}
}

export function localeRedirect(url: URL): LocaleRedirect | undefined {
	const pathLocale = firstPathSegment(url);
	if (!pathLocale) return undefined;

	const normalizedPathLocale = pathLocale.toLowerCase();
	const legacyLocale = legacyLocales[normalizedPathLocale];
	if (legacyLocale) {
		return {
			location: replaceFirstPathSegment(url, legacyLocale),
			locale: legacyLocale,
			permanent: true
		};
	}

	const supportedLocale = locales.find((locale) => locale.toLowerCase() === normalizedPathLocale);
	if (supportedLocale === 'en') {
		return {
			location: replaceFirstPathSegment(url),
			locale: 'en',
			permanent: true
		};
	}
	if (supportedLocale && pathLocale !== supportedLocale) {
		return {
			location: replaceFirstPathSegment(url, supportedLocale),
			locale: supportedLocale,
			permanent: true
		};
	}
	if (supportedLocale || !isLanguageTag(pathLocale)) return undefined;

	return {
		location: replaceFirstPathSegment(url),
		locale: 'en',
		permanent: false
	};
}

export function detectInitialLocale(request?: Request): Locale | undefined {
	if (!request) return undefined;

	const pathLocale = firstPathSegment(new URL(request.url));
	const localizedPath = locales.find(
		(locale) => locale.toLowerCase() === pathLocale?.toLowerCase()
	);
	if (localizedPath) return localizedPath;

	const cookieLocale = request.headers.get('cookie')?.match(localeCookiePattern)?.[1];
	if (locales.includes(cookieLocale as Locale)) return undefined;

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
					? 'zh-TW'
					: 'zh-CN';
			}
			if (locales.includes(language as Locale)) return language as Locale;
		} catch {
			// Ignore wildcards and malformed language tags.
		}
	}

	return 'en';
}
