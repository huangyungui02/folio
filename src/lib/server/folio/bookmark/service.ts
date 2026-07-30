import {
	addBookmark,
	findAllBookmarkedFolioIds,
	findBookmark,
	findBookmarkedFolioIds,
	isPublicFolio,
	removeBookmark
} from './repository';
import { getPublicFolioCards } from '../service';
import type { ContentLanguage } from '$lib/content-language';

export async function getBookmarkedFolioIds(userId: string, folioIds: string[]) {
	return new Set(await findBookmarkedFolioIds(userId, folioIds));
}

export async function getBookmarkedFolios(userId: string, language: ContentLanguage) {
	const folioIds = await findAllBookmarkedFolioIds(userId);
	return getPublicFolioCards(language, folioIds);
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

export async function getBookmarkedCount(userId: string) {
	const ids = await findAllBookmarkedFolioIds(userId);
	return ids.length;
}

