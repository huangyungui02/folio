import { env } from '$env/dynamic/private';
import { generateRedemptionCode, redemptionDaysSchema, verifyRedemptionCode } from './code';
import { redeemCodeForUser } from './repository';
export { getAccessStatus } from './period';

function redemptionSecret() {
	if (!env.REDEMPTION_CODE_SECRET) throw new Error('REDEMPTION_CODE_SECRET is not set.');
	return env.REDEMPTION_CODE_SECRET;
}

export async function generateAccessCode(days: number, now = new Date()) {
	return generateRedemptionCode(redemptionDaysSchema.parse(days), redemptionSecret(), now);
}

export async function redeemAccessCode(userId: string, code: string, now = new Date()) {
	const payload = await verifyRedemptionCode(code, redemptionSecret());
	return redeemCodeForUser(userId, payload, now);
}
