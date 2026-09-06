import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { m } from '$lib/paraglide/messages';
import { defineCustomServerStrategy, locales, type Locale } from '$lib/paraglide/runtime';
import { paraglideMiddleware } from '$lib/paraglide/server';
import { detectInitialLocale } from '$lib/server/i18n/request-locale';
import { MAX_MEDIA_BYTES, uploadMedia } from '$lib/server/media';
import { createSubmission, type DraftInput } from './service';

vi.mock('$lib/server/db', () => ({ db: {} }));

const catalogs = Object.fromEntries(
	locales.map((locale) => [
		locale,
		JSON.parse(readFileSync(`messages/${locale}.json`, 'utf8')) as Record<string, string>
	])
);
const keys = Object.keys(catalogs.en).filter((key) => key.startsWith('submission_'));
const placeholders = (text: string) =>
	[...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

async function inLocale(
	locale: Locale,
	run: () => Promise<void> | void,
	path = '/submissions/new'
) {
	await paraglideMiddleware(
		new Request(`https://example.com${path}`, {
			headers: { cookie: `PARAGLIDE_LOCALE=${locale}` }
		}),
		async ({ locale: resolved }) => {
			expect(resolved).toBe(locale);
			await run();
			return new Response('ok');
		}
	);
}

beforeAll(async () => {
	defineCustomServerStrategy('custom-browser-language', { getLocale: detectInitialLocale });
	await inLocale('en', () => {});
});

describe('submission translations', () => {
	it.each(locales)('has complete messages and matching placeholders in %s', (locale) => {
		expect(
			Object.keys(catalogs[locale])
				.filter((key) => key.startsWith('submission_'))
				.sort()
		).toEqual([...keys].sort());
		for (const key of keys) {
			expect(catalogs[locale][key].trim(), key).not.toBe('');
			expect(placeholders(catalogs[locale][key]), key).toEqual(placeholders(catalogs.en[key]));
		}
	});

	it('isolates message languages between concurrent requests', async () => {
		await Promise.all(
			locales.map((locale) =>
				inLocale(locale, async () => {
					await Promise.resolve();
					expect(m.submission_saved()).toBe(catalogs[locale].submission_saved);
					expect(m.submission_incomplete_language({ language: '日本語' })).toBe(
						catalogs[locale].submission_incomplete_language.replace('{language}', '日本語')
					);
				})
			)
		);
	});

	it('uses the chosen language for the unprefixed admin review route', async () => {
		await inLocale(
			'fr',
			() => {
				expect(m.submission_review_title()).toBe(catalogs.fr.submission_review_title);
			},
			'/admin/folios'
		);
	});
});

describe('localized submission validation', () => {
	const bucket = { put: vi.fn(), delete: vi.fn() } as unknown as R2Bucket;
	const files = { imageLandscape: null, imagePortrait: null, bgm: null };
	const draft: DraftInput = {
		primaryLocale: 'en',
		translations: [],
		themes: [],
		instructions: '',
		relatedPerson: '',
		publishOnApproval: true,
		removeImagePortrait: false,
		removeBgm: false
	};

	it.each(locales)('reports the missing primary language in %s', async (locale) => {
		await inLocale(locale, async () => {
			await expect(createSubmission(bucket, 'user', draft, files, true)).rejects.toThrow(
				catalogs[locale].submission_incomplete_primary.replace('{language}', 'English')
			);
		});
	});

	it('identifies an incomplete non-primary translation in the interface language', async () => {
		await inLocale('de', async () => {
			await expect(
				createSubmission(
					bucket,
					'user',
					{
						...draft,
						translations: [
							{ lang: 'en', title: 'Title', subtitle: 'Subtitle', introduction: 'Introduction' },
							{ lang: 'ja', title: '題名', subtitle: '', introduction: '' }
						]
					},
					files,
					true
				)
			).rejects.toThrow(catalogs.de.submission_incomplete_language.replace('{language}', '日本語'));
		});
	});

	it.each(locales)('keeps media validation localized per request in %s', async (locale) => {
		await inLocale(locale, async () => {
			await expect(
				uploadMedia(bucket, 'cover', 'id', new File([], 'empty.png', { type: 'image/png' }))
			).rejects.toThrow(catalogs[locale].submission_media_empty);
			await expect(
				uploadMedia(
					bucket,
					'cover',
					'id',
					new File([new Uint8Array(MAX_MEDIA_BYTES)], 'large.png', { type: 'image/png' })
				)
			).rejects.toThrow(catalogs[locale].submission_media_size);
			expect(bucket.put).not.toHaveBeenCalled();
		});
	});
});
