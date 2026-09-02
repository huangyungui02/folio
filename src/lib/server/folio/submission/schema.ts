import { relations, sql } from 'drizzle-orm';
import {
	boolean,
	check,
	index,
	jsonb,
	pgTable,
	text,
	timestamp,
	uuid,
	varchar
} from 'drizzle-orm/pg-core';
import type { ContentLanguage } from '$lib/content-language';
import { users } from '$lib/server/auth/schema';
import { folios } from '$lib/server/folio/schema';

const createdAt = timestamp('created_at', { withTimezone: true }).defaultNow().notNull();
const updatedAt = timestamp('updated_at', { withTimezone: true })
	.defaultNow()
	.$onUpdate(() => new Date())
	.notNull();

export type FolioSubmissionStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type FolioSubmissionTranslation = {
	title: string;
	subtitle: string;
	introduction: string;
};
export type FolioSubmissionTranslations = Partial<
	Record<ContentLanguage, FolioSubmissionTranslation>
>;

export const folioSubmissions = pgTable(
	'folio_submissions',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		status: text('status').$type<FolioSubmissionStatus>().default('draft').notNull(),
		currentLanguage: varchar('current_language', { length: 16 }).$type<ContentLanguage>().notNull(),
		translations: jsonb('translations')
			.$type<FolioSubmissionTranslations>()
			.default(sql`'{}'::jsonb`)
			.notNull(),
		themes: text('themes')
			.array()
			.default(sql`'{}'::text[]`)
			.notNull(),
		direction: text('direction'),
		rules: text('rules'),
		relatedPerson: text('related_person'),
		imageLandscape: text('image_landscape'),
		imagePortrait: text('image_portrait'),
		bgm: text('bgm'),
		publishOnApproval: boolean('publish_on_approval').default(true).notNull(),
		reviewMessage: text('review_message'),
		submittedAt: timestamp('submitted_at', { withTimezone: true }),
		reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
		createdAt,
		updatedAt
	},
	(table) => [
		check(
			'folio_submissions_status_check',
			sql`${table.status} in ('draft', 'submitted', 'approved', 'rejected')`
		),
		check('folio_submissions_themes_count_check', sql`cardinality(${table.themes}) <= 3`),
		index('idx_folio_submissions_user_updated_at').on(table.userId, table.updatedAt),
		index('idx_folio_submissions_status_submitted_at').on(table.status, table.submittedAt)
	]
);

export const folioSubmissionsRelations = relations(folioSubmissions, ({ one }) => ({
	user: one(users, { fields: [folioSubmissions.userId], references: [users.id] }),
	folio: one(folios, { fields: [folioSubmissions.id], references: [folios.id] })
}));
