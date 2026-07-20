import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { folios } from '$lib/server/folio/schema';
import { folioBookmarks } from './schema';

export async function findBookmarkedFolioIds(userId: string, folioIds: string[]) {
	if (folioIds.length === 0) return [];

	const rows = await db
		.select({ folioId: folioBookmarks.folioId })
		.from(folioBookmarks)
		.where(and(eq(folioBookmarks.userId, userId), inArray(folioBookmarks.folioId, folioIds)));

	return rows.map((row) => row.folioId);
}

export async function findAllBookmarkedFolioIds(userId: string) {
	const rows = await db
		.select({ folioId: folioBookmarks.folioId })
		.from(folioBookmarks)
		.where(eq(folioBookmarks.userId, userId))
		.orderBy(desc(folioBookmarks.createdAt));

	return rows.map((row) => row.folioId);
}

export async function findBookmark(userId: string, folioId: string) {
	const [bookmark] = await db
		.select({ folioId: folioBookmarks.folioId })
		.from(folioBookmarks)
		.where(and(eq(folioBookmarks.userId, userId), eq(folioBookmarks.folioId, folioId)))
		.limit(1);

	return bookmark ?? null;
}

export async function isPublicFolio(folioId: string) {
	const [folio] = await db
		.select({ id: folios.id })
		.from(folios)
		.where(and(eq(folios.id, folioId), eq(folios.isPublic, true)))
		.limit(1);

	return folio !== undefined;
}

export async function addBookmark(userId: string, folioId: string) {
	await db
		.insert(folioBookmarks)
		.values({ userId, folioId })
		.onConflictDoNothing({ target: [folioBookmarks.userId, folioBookmarks.folioId] });
}

export async function removeBookmark(userId: string, folioId: string) {
	await db
		.delete(folioBookmarks)
		.where(and(eq(folioBookmarks.userId, userId), eq(folioBookmarks.folioId, folioId)));
}
