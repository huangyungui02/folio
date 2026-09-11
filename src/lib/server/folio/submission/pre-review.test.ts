import { describe, expect, it } from 'vitest';
import {
	buildPreReviewInput,
	buildPreReviewText,
	formatPreReviewMessage,
	parsePreReviewResult
} from './pre-review';

const passing = {
	decision: 'pass' as const,
	dimensions: {
		language: 'pass' as const,
		coherence: 'pass' as const,
		locale_consistency: 'pass' as const,
		quality: 'pass' as const,
		safety: 'pass' as const,
		ip: 'pass' as const
	},
	issues: []
};

describe('Folio pre-review result', () => {
	it('accepts a consistent pass result', () => {
		expect(parsePreReviewResult(JSON.stringify(passing))).toEqual(passing);
	});

	it('rejects malformed and contradictory results', () => {
		expect(() => parsePreReviewResult('not json')).toThrow();
		expect(() =>
			parsePreReviewResult(JSON.stringify({ ...passing, decision: 'fail', issues: [] }))
		).toThrow();
	});

	it('requires a failed dimension to have an issue', () => {
		expect(() =>
			parsePreReviewResult(
				JSON.stringify({
					...passing,
					decision: 'fail',
					dimensions: { ...passing.dimensions, safety: 'fail' },
					issues: [{ dimension: 'quality', field: null, message: 'Unrelated.' }]
				})
			)
		).toThrow();
	});

	it('formats only issues belonging to failed dimensions and caps the result', () => {
		const result = parsePreReviewResult(
			JSON.stringify({
				...passing,
				decision: 'fail',
				dimensions: { ...passing.dimensions, quality: 'fail' },
				issues: [
					{ dimension: 'quality', field: 'instructions', message: '内容过于空泛。' },
					{ dimension: 'coherence', field: null, message: '仅供人工关注。' }
				]
			})
		);
		expect(formatPreReviewMessage(result)).toBe('未通过预审核：\n1. 内容过于空泛。');
		expect(formatPreReviewMessage(result)).not.toContain('[quality]');
		expect(formatPreReviewMessage(result)).not.toContain('仅供人工关注');
		expect(formatPreReviewMessage(result, 'zh-CN', 12).length).toBeLessThanOrEqual(12);
		expect(formatPreReviewMessage(result, 'zh-CN', 12)).toMatch(/…$/);
	});
});

describe('Folio pre-review input', () => {
	it('uses an explicit whitelist that excludes themes and related person', () => {
		const text = buildPreReviewText({
			primaryLocale: 'zh-CN',
			translations: {
				'zh-CN': { title: '标题', subtitle: '副标题', introduction: '简介' }
			},
			instructions: '体验指令',
			// @ts-expect-error Verifies that extra row fields are not serialized.
			themes: ['主题'],
			relatedPerson: '人物'
		});
		expect(text).toContain('体验指令');
		expect(text).not.toContain('主题');
		expect(text).not.toContain('人物');
	});

	it('includes both images and audio inline in one input', async () => {
		const bucket = {
			get: async (key: string) => ({
				key,
				size: 4,
				httpMetadata: {
					contentType: key.endsWith('.png')
						? 'image/png'
						: key.endsWith('.webp')
							? 'image/webp'
							: 'audio/ogg'
				},
				arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer
			})
		};
		const input = await buildPreReviewInput(bucket, {
			primaryLocale: 'en',
			translations: { en: { title: 'Title', subtitle: 'Subtitle', introduction: 'Intro' } },
			instructions: 'Instructions',
			imageLandscape: 'folios/id/landscape.png',
			imagePortrait: 'folios/id/portrait.webp',
			bgm: 'folios/id/audio.ogg'
		});

		expect(input.map((content) => content.type)).toEqual(['text', 'image', 'image', 'audio']);
		expect(input[1]).toMatchObject({
			type: 'image',
			data: 'AQIDBA==',
			mime_type: 'image/png'
		});
		expect(input[3]).toMatchObject({ type: 'audio', data: 'AQIDBA==', mime_type: 'audio/ogg' });
	});
});
