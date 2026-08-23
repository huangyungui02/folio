import { eq } from 'drizzle-orm';
import { users } from '$lib/server/auth/schema';
import { db } from '$lib/server/db';

export async function findUserProfile(userId: string) {
	return db.query.users.findFirst({
		where: eq(users.id, userId),
		columns: { image: true }
	});
}

export async function saveUserName(userId: string, name: string) {
	await db.update(users).set({ name }).where(eq(users.id, userId));
}

export async function saveUserImage(userId: string, image: string | null) {
	await db.update(users).set({ image }).where(eq(users.id, userId));
}
