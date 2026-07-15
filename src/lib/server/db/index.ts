import { drizzle } from 'drizzle-orm/node-postgres';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Client, Pool } from 'pg';
import * as schema from './schema';
import { getRequestEvent } from '$app/server';

export type Database = NodePgDatabase<typeof schema>;

let localDb: Database | undefined;

export function getLocalDb(connectionString: string): Database {
	if (localDb) return localDb;

	const pool = new Pool({ connectionString, max: 5, allowExitOnIdle: true });
	pool.on('error', (error) => console.error('Local database pool error', error));
	localDb = drizzle(pool, { schema });
	return localDb;
}

export async function createRequestDb(connectionString: string): Promise<Database> {
	const client = new Client({ connectionString });
	client.on('error', (error) => console.error('Database client error', error));
	await client.connect();
	return drizzle(client, { schema });
}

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
