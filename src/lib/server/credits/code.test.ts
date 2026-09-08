import { describe, expect, it } from 'vitest';
import {
	generateRedemptionCode,
	InvalidRedemptionCodeError,
	redemptionCreditsSchema,
	verifyRedemptionCode
} from './code';

const secret = 'test-redemption-secret-with-at-least-32-bytes';
const issuedAt = new Date('2026-09-08T12:34:56.000Z');

describe('credit redemption codes', () => {
	it('round-trips credits without changing the signed payload layout', async () => {
		const generated = await generateRedemptionCode(30, secret, issuedAt);
		const verified = await verifyRedemptionCode(generated.code, secret);

		expect(generated.credits).toBe(30);
		expect(verified.credits).toBe(30);
		expect(verified.code).toBe(generated.code);
		expect(verified.issuedAt.getTime()).toBe(generated.issuedAt.getTime());
	});

	it('uses the full nine-bit credit range', async () => {
		const generated = await generateRedemptionCode(511, secret, issuedAt);
		const verified = await verifyRedemptionCode(generated.code, secret);

		expect(verified.credits).toBe(511);
		expect(redemptionCreditsSchema.safeParse(512).success).toBe(false);
	});

	it('rejects a code signed with another secret', async () => {
		const generated = await generateRedemptionCode(100, secret, issuedAt);

		await expect(
			verifyRedemptionCode(generated.code, 'another-test-secret-with-at-least-32-bytes')
		).rejects.toBeInstanceOf(InvalidRedemptionCodeError);
	});
});
