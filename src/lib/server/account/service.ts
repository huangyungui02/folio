import { deleteMedia, storedMediaKey, uploadMedia } from '$lib/server/media';
import { findUserProfile, saveUserImage, saveUserName } from './repository';

export async function updateUserName(userId: string, name: string) {
	await saveUserName(userId, name);
}

export async function updateUserAvatar(bucket: R2Bucket, userId: string, avatar: File) {
	const current = await findUserProfile(userId);
	if (!current) throw new Error('User not found while updating profile.');

	const uploaded = await uploadMedia(bucket, 'userAvatar', userId, avatar);

	try {
		await saveUserImage(userId, uploaded.key);
	} catch (error) {
		await deleteMedia(bucket, uploaded.key);
		throw error;
	}

	const previousKey = storedMediaKey(current.image);
	if (previousKey && previousKey !== uploaded.key) {
		try {
			await deleteMedia(bucket, previousKey);
		} catch (error) {
			console.error('Previous user avatar cleanup failed', error);
		}
	}
}
