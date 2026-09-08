import { describe, expect, it } from 'vitest';
import { assertSubmissionReady } from './service';

const complete = {
	primaryLocale: 'en' as const,
	translations: {
		en: { title: 'Title', subtitle: 'Subtitle', introduction: 'Introduction' }
	},
	themes: ['Reflection'],
	instructions: 'Guide the experience.',
	imageLandscape: 'cover/key'
};

describe('submission readiness', () => {
	it('accepts a complete submission regardless of status fields outside the rule', () => {
		expect(() => assertSubmissionReady(complete)).not.toThrow();
	});

	it.each([
		{ ...complete, translations: {} },
		{ ...complete, themes: [] },
		{ ...complete, instructions: '' },
		{ ...complete, imageLandscape: null },
		{
			...complete,
			translations: {
				...complete.translations,
				'zh-CN': { title: '标题', subtitle: '', introduction: '介绍' }
			}
		}
	])('rejects incomplete required data', (submission) => {
		expect(() => assertSubmissionReady(submission)).toThrow();
	});
});
