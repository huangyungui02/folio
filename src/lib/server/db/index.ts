import { getRequestEvent } from '$app/server';
import type { Database } from './client';

export { createDatabaseClient, createRequestDb, getLocalDb, type Database } from './client';

function getDb(): Database {
	const { db } = getRequestEvent().locals;
	if (!db) throw new Error('Database is not initialized for this request.');
	return db;
}

export const db = new Proxy({} as Database, {
	get(_, property, receiver) {
		return Reflect.get(getDb(), property, receiver);
	}
});
