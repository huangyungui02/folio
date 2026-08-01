import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { users } from '$lib/server/auth/schema';
import { accessRedemptions } from './schema';
import type { VerifiedRedemptionCode } from './code';
import { calculateAccessExpiration } from './period';

export class CodeAlreadyRedeemedError extends Error {
	constructor() {
		super('Redemption code has already been used.');
		this.name = 'CodeAlreadyRedeemedError';
	}
}

export async function redeemCodeForUser(
	userId: string,
	payload: VerifiedRedemptionCode,
	now = new Date()
) {
	return db.transaction(async (transaction) => {
		const [user] = await transaction
			.select({ accessExpiresAt: users.accessExpiresAt })
			.from(users)
			.where(eq(users.id, userId))
			.for('update');
		if (!user) throw new Error('User not found while redeeming access code.');

		const inserted = await transaction
			.insert(accessRedemptions)
			.values({
				id: payload.id,
				code: payload.code,
				userId,
				days: payload.days,
				issuedAt: payload.issuedAt,
				redeemedAt: now
			})
			.onConflictDoNothing({ target: accessRedemptions.id })
			.returning({ id: accessRedemptions.id });
		if (!inserted.length) throw new CodeAlreadyRedeemedError();

		const accessExpiresAt = calculateAccessExpiration(user.accessExpiresAt, payload.days, now);
		await transaction.update(users).set({ accessExpiresAt }).where(eq(users.id, userId));

		return { days: payload.days, accessExpiresAt };
	});
}
