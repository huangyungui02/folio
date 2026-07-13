import { drizzle } from 'drizzle-orm/node-postgres';
import { Client } from 'pg';
import * as schema from './schema';
import { getRequestEvent } from '$app/server';

export async function createDb(connectionString: string) {
	const client = new Client({ connectionString });
	await client.connect();
	return {
		db: drizzle(client, { schema }),
		close: () => client.end()
	};
}

export type Database = Awaited<ReturnType<typeof createDb>>['db'];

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
