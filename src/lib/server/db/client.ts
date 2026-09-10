import { drizzle } from 'drizzle-orm/node-postgres';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Client, Pool } from 'pg';
import * as schema from './schema';

export type Database = NodePgDatabase<typeof schema>;

let localDb: Database | undefined;

export function getLocalDb(connectionString: string): Database {
	if (localDb) return localDb;

	const pool = new Pool({ connectionString, max: 5, allowExitOnIdle: true });
	pool.on('error', (error) => console.error('Local database pool error', error));
	localDb = drizzle(pool, { schema });
	return localDb;
}

export async function createDatabaseClient(connectionString: string) {
	const client = new Client({ connectionString });
	client.on('error', (error) => console.error('Database client error', error));
	await client.connect();
	return {
		db: drizzle(client, { schema }),
		close: () => client.end()
	};
}

export async function createRequestDb(connectionString: string): Promise<Database> {
	return (await createDatabaseClient(connectionString)).db;
}
