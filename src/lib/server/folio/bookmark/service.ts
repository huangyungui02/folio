import {
	addBookmark,
	findBookmark,
	findBookmarkedFolioIds,
	isPublicFolio,
	removeBookmark
} from './repository';

export async function getBookmarkedFolioIds(userId: string, folioIds: string[]) {
	return new Set(await findBookmarkedFolioIds(userId, folioIds));
}

export async function getFolioBookmarkStatus(userId: string, folioId: string) {
	return (await findBookmark(userId, folioId)) !== null;
}

export async function setFolioBookmark(userId: string, folioId: string, bookmarked: boolean) {
	if (bookmarked) {
		if (!(await isPublicFolio(folioId))) return null;
		await addBookmark(userId, folioId);
	} else {
		await removeBookmark(userId, folioId);
	}

	return bookmarked;
}
