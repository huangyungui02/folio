import { describe, expect, it } from 'vitest';
import { detectInitialLocale, localeRedirect } from './request-locale';

describe('localeRedirect', () => {
	it('redirects legacy Chinese locale URLs to their new locale codes', () => {
		expect(localeRedirect(new URL('https://example.com/zh-Hans/folio/1?from=old'))).toEqual({
			location: '/zh-CN/folio/1?from=old',
			locale: 'zh-CN',
			permanent: true
		});
		expect(localeRedirect(new URL('https://example.com/zh-Hant'))).toEqual({
			location: '/zh-TW',
			locale: 'zh-TW',
			permanent: true
		});
	});

	it('falls unsupported language URLs back to the unprefixed English URL', () => {
		expect(localeRedirect(new URL('https://example.com/es/folio/1'))).toEqual({
			location: '/folio/1',
			locale: 'en',
			permanent: false
		});
		expect(localeRedirect(new URL('https://example.com/en/history'))).toEqual({
			location: '/history',
			locale: 'en',
			permanent: true
		});
	});

	it('leaves supported and ordinary application paths unchanged', () => {
		expect(localeRedirect(new URL('https://example.com/zh-CN/folio/1'))).toBeUndefined();
		expect(localeRedirect(new URL('https://example.com/folio/1'))).toBeUndefined();
		expect(localeRedirect(new URL('https://example.com/api/folio/1'))).toBeUndefined();
	});
});

describe('detectInitialLocale', () => {
	it('lets an explicit locale URL override the existing locale cookie', () => {
		const request = new Request('https://example.com/zh-TW/folio/1', {
			headers: { cookie: 'PARAGLIDE_LOCALE=en' }
		});

		expect(detectInitialLocale(request)).toBe('zh-TW');
	});

	it('maps browser Chinese preferences to region-based locale codes', () => {
		const simplified = new Request('https://example.com/', {
			headers: { 'accept-language': 'zh-Hans-CN,zh;q=0.9' }
		});
		const traditional = new Request('https://example.com/', {
			headers: { 'accept-language': 'zh-HK,zh;q=0.9' }
		});

		expect(detectInitialLocale(simplified)).toBe('zh-CN');
		expect(detectInitialLocale(traditional)).toBe('zh-TW');
	});
});
