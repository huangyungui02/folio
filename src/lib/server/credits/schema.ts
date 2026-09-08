import { relations } from 'drizzle-orm';
import { index, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { users } from '$lib/server/auth/schema';

export const redemptions = pgTable(
	'redemptions',
	{
		id: text('id').primaryKey(),
		code: text('code').notNull(),
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		credits: integer('credits'),
		issuedAt: timestamp('issued_at', { withTimezone: true }).notNull(),
		redeemedAt: timestamp('redeemed_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [index('redemptions_user_id_redeemed_at_idx').on(table.userId, table.redeemedAt)]
);

export const redemptionsRelations = relations(redemptions, ({ one }) => ({
	user: one(users, {
		fields: [redemptions.userId],
		references: [users.id]
	})
}));
