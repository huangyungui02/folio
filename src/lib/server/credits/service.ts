import { env } from '$env/dynamic/private';
import { generateRedemptionCode, redemptionCreditsSchema, verifyRedemptionCode } from './code';
import { deductCredit, getUserCredits, redeemCodeForUser, refundCredit } from './repository';

export class CreditsExhaustedError extends Error {
	constructor() {
		super('Your AI credits have been used up.');
		this.name = 'CreditsExhaustedError';
	}
}

function redemptionSecret() {
	if (!env.REDEMPTION_CODE_SECRET) throw new Error('REDEMPTION_CODE_SECRET is not set.');
	return env.REDEMPTION_CODE_SECRET;
}

export async function generateCreditsCode(credits: number, now = new Date()) {
	return generateRedemptionCode(redemptionCreditsSchema.parse(credits), redemptionSecret(), now);
}

export async function redeemCreditsCode(userId: string, code: string, now = new Date()) {
	const payload = await verifyRedemptionCode(code, redemptionSecret());
	return redeemCodeForUser(userId, payload, now);
}

export async function getCredits(userId: string) {
	const credits = await getUserCredits(userId);
	if (credits === null) throw new Error('User not found while reading AI credits.');
	return credits;
}

export async function reserveCredit(userId: string) {
	const credits = await deductCredit(userId);
	if (credits === null) throw new CreditsExhaustedError();
	return credits;
}

export { refundCredit };
