import { relations, sql } from 'drizzle-orm';
import {
	check,
	index,
	integer,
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

export type FolioSubmissionStatus = 'draft' | 'pre_review' | 'submitted' | 'approved' | 'rejected';
export type FolioPreReviewMessage = {
	submissionId: string;
	reviewRevision: number;
};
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
		reviewRevision: integer('review_revision').default(0).notNull(),
		primaryLocale: varchar('primary_locale', { length: 16 }).$type<ContentLanguage>().notNull(),
		translations: jsonb('translations')
			.$type<FolioSubmissionTranslations>()
			.default(sql`'{}'::jsonb`)
			.notNull(),
		themes: text('themes')
			.array()
			.default(sql`'{}'::text[]`)
			.notNull(),
		instructions: text('instructions').notNull(),
		relatedPerson: text('related_person'),
		imageLandscape: text('image_landscape'),
		imagePortrait: text('image_portrait'),
		bgm: text('bgm'),
		reviewMessage: text('review_message'),
		submittedAt: timestamp('submitted_at', { withTimezone: true }),
		reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
		createdAt,
		updatedAt
	},
	(table) => [
		check(
			'folio_submissions_status_check',
			sql`${table.status} in ('draft', 'pre_review', 'submitted', 'approved', 'rejected')`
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
