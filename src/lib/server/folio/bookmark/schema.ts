import { index, pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from '$lib/server/auth/schema';
import { folios } from '$lib/server/folio/schema';

export const folioBookmarks = pgTable(
	'folio_bookmarks',
	{
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		folioId: uuid('folio_id')
			.notNull()
			.references(() => folios.id, { onDelete: 'cascade' }),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [
		primaryKey({ columns: [table.userId, table.folioId] }),
		index('idx_folio_bookmarks_user_created_at').on(table.userId, table.createdAt),
		index('idx_folio_bookmarks_folio_id').on(table.folioId)
	]
);
