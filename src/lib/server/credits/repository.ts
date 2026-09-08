import { and, eq, gt, sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { users } from '$lib/server/auth/schema';
import { redemptions } from './schema';
import type { VerifiedRedemptionCode } from './code';

export class CodeAlreadyRedeemedError extends Error {
	constructor() {
		super('Redemption code has already been used.');
		this.name = 'CodeAlreadyRedeemedError';
	}
}

export async function getUserCredits(userId: string) {
	const [user] = await db
		.select({ credits: users.credits })
		.from(users)
		.where(eq(users.id, userId));
	return user?.credits ?? null;
}

export async function deductCredit(userId: string) {
	const [user] = await db
		.update(users)
		.set({ credits: sql`${users.credits} - 1` })
		.where(and(eq(users.id, userId), gt(users.credits, 0)))
		.returning({ credits: users.credits });
	return user?.credits ?? null;
}

export async function refundCredit(userId: string) {
	const [user] = await db
		.update(users)
		.set({ credits: sql`${users.credits} + 1` })
		.where(eq(users.id, userId))
		.returning({ credits: users.credits });
	if (!user) throw new Error('User not found while refunding an AI credit.');
	return user.credits;
}

export async function redeemCodeForUser(
	userId: string,
	payload: VerifiedRedemptionCode,
	now = new Date()
) {
	return db.transaction(async (transaction) => {
		const [user] = await transaction
			.select({ credits: users.credits })
			.from(users)
			.where(eq(users.id, userId))
			.for('update');
		if (!user) throw new Error('User not found while redeeming access code.');

		const inserted = await transaction
			.insert(redemptions)
			.values({
				id: payload.id,
				code: payload.code,
				userId,
				credits: payload.credits,
				issuedAt: payload.issuedAt,
				redeemedAt: now
			})
			.onConflictDoNothing({ target: redemptions.id })
			.returning({ id: redemptions.id });
		if (!inserted.length) throw new CodeAlreadyRedeemedError();

		const [updated] = await transaction
			.update(users)
			.set({ credits: sql`${users.credits} + ${payload.credits}` })
			.where(eq(users.id, userId))
			.returning({ credits: users.credits });
		if (!updated) throw new Error('User not found while adding redeemed credits.');

		return { addedCredits: payload.credits, credits: updated.credits };
	});
}
