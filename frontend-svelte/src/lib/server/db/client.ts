import { building } from '$app/environment';
import { env } from '$env/dynamic/private';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';

type Db = ReturnType<typeof drizzle<typeof schema>>;

let db: Db | undefined;

export function getDb(): Db {
	if (!db && !building) {
		const sqlite = new Database(env.DATABASE_URL ?? 'local.db');
		db = drizzle(sqlite, { schema });
	}

	if (!db) {
		throw new Error('Database is not available during build');
	}

	return db;
}
