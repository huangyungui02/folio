import { relations } from 'drizzle-orm';
import { index, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { users } from '$lib/server/auth/schema';

export const accessRedemptions = pgTable(
	'access_redemptions',
	{
		id: text('id').primaryKey(),
		code: text('code').notNull(),
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		days: integer('days').notNull(),
		issuedAt: timestamp('issued_at', { withTimezone: true }).notNull(),
		redeemedAt: timestamp('redeemed_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [index('access_redemptions_user_id_redeemed_at_idx').on(table.userId, table.redeemedAt)]
);

export const accessRedemptionsRelations = relations(accessRedemptions, ({ one }) => ({
	user: one(users, {
		fields: [accessRedemptions.userId],
		references: [users.id]
	})
}));
