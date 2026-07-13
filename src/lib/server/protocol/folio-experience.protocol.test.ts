import { describe, expect, it } from 'vitest';
import { FolioStreamParser, parseFolioResponse } from './folio-experience.protocol';

describe('Folio experience protocol', () => {
	it('streams only the assistant response and parses three choices', () => {
		const parser = new FolioStreamParser();
		const chunks = [
			'You open the door.\n\n<opt',
			'ions><opt>Enter</opt><opt>Wait</opt><opt>Leave</opt></options>'
		];
		const visible = chunks.map((chunk) => parser.push(chunk)).join('');

		expect(visible.trim()).toBe('You open the door.');
		expect(parseFolioResponse(parser.rawContent())).toEqual({
			body: 'You open the door.',
			options: ['Enter', 'Wait', 'Leave'],
			ended: false
		});
	});

	it('parses an ending response', () => {
		expect(parseFolioResponse('The morning ends.\n<end>')).toEqual({
			body: 'The morning ends.',
			options: [],
			ended: true
		});
	});

	it('rejects malformed choices', () => {
		expect(() => parseFolioResponse('A response\n<options><opt>Only one</opt></options>')).toThrow(
			'Folio options must contain exactly three choices'
		);
	});

	it('normalizes leading whitespace in visible streamed content', () => {
		const parser = new FolioStreamParser();
		parser.push('  A response\n<options>');
		expect(parser.visibleContent()).toBe('A response');
	});
});
