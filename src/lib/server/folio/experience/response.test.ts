import { describe, expect, it } from 'vitest';
import { createFolioResponseStreamFilter, parseFolioResponse } from './response';

describe('Folio response parsing', () => {
	it('parses visible content and metadata', () => {
		expect(
			parseFolioResponse(
				'Hello\n\n<metadata>{"options":["A","B","C"],"state":"waiting"}</metadata>'
			)
		).toEqual({ content: 'Hello', options: ['A', 'B', 'C'], state: 'waiting' });
	});

	it.each([
		'Hello',
		'Hello<metadata>',
		'<metadata>{"options":[],"state":"waiting"}</metadata>',
		'Hello<metadata>not json</metadata>',
		'Hello<metadata>{"options":[],"state":"waiting"}</metadata>after'
	])('rejects malformed output: %s', (raw) => {
		expect(() => parseFolioResponse(raw)).toThrow();
	});
});

describe('Folio response stream filtering', () => {
	it('hides metadata when the opening tag crosses chunk boundaries', () => {
		const filter = createFolioResponseStreamFilter();
		const visible = ['Hello', ' world\n\n<meta', 'data>{"state":"hidden"}', '</metadata>']
			.map((chunk) => filter.push(chunk))
			.join('');
		expect(visible + filter.finish()).toBe('Hello world\n\n');
	});

	it('flushes all content if no metadata tag is present', () => {
		const filter = createFolioResponseStreamFilter();
		expect(filter.push('plain') + filter.finish()).toBe('plain');
	});
});
