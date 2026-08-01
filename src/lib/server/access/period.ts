const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function getAccessStatus(
	accessExpiresAt: Date | string | null | undefined,
	now = new Date()
) {
	const expiresAt =
		accessExpiresAt instanceof Date
			? accessExpiresAt
			: accessExpiresAt
				? new Date(accessExpiresAt)
				: null;
	return {
		active:
			expiresAt !== null &&
			Number.isFinite(expiresAt.getTime()) &&
			expiresAt.getTime() > now.getTime(),
		accessExpiresAt: expiresAt
	};
}

export function calculateAccessExpiration(current: Date, days: number, now = new Date()) {
	return new Date(Math.max(current.getTime(), now.getTime()) + days * DAY_IN_MS);
}
