import { relations, sql } from 'drizzle-orm';
import {
	boolean,
	check,
	index,
	integer,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uniqueIndex,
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

export const folioSubmissions = pgTable(
	'folio_submissions',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		status: text('status').$type<FolioSubmissionStatus>().default('draft').notNull(),
		currentLanguage: varchar('current_language', { length: 16 }).$type<ContentLanguage>().notNull(),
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
		index('idx_folio_submissions_user_updated_at').on(table.userId, table.updatedAt),
		index('idx_folio_submissions_status_submitted_at').on(table.status, table.submittedAt)
	]
);

export const folioSubmissionTranslations = pgTable(
	'folio_submission_translations',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		submissionId: uuid('submission_id')
			.notNull()
			.references(() => folioSubmissions.id, { onDelete: 'cascade' }),
		lang: varchar('lang', { length: 16 }).$type<ContentLanguage>().notNull(),
		title: varchar('title', { length: 128 }).notNull(),
		subtitle: text('subtitle').notNull(),
		introduction: text('introduction').notNull(),
		createdAt,
		updatedAt
	},
	(table) => [
		uniqueIndex('folio_submission_translations_submission_lang_unique').on(
			table.submissionId,
			table.lang
		),
		index('idx_folio_submission_translations_submission_id').on(table.submissionId)
	]
);

export const folioSubmissionThemes = pgTable(
	'folio_submission_themes',
	{
		submissionId: uuid('submission_id')
			.notNull()
			.references(() => folioSubmissions.id, { onDelete: 'cascade' }),
		name: varchar('name', { length: 128 }).notNull(),
		sortOrder: integer('sort_order').default(0).notNull(),
		createdAt
	},
	(table) => [
		primaryKey({ columns: [table.submissionId, table.name] }),
		check('folio_submission_themes_sort_order_check', sql`${table.sortOrder} between 0 and 2`),
		index('idx_folio_submission_themes_submission_sort').on(table.submissionId, table.sortOrder)
	]
);

export const folioSubmissionsRelations = relations(folioSubmissions, ({ one, many }) => ({
	user: one(users, { fields: [folioSubmissions.userId], references: [users.id] }),
	folio: one(folios, { fields: [folioSubmissions.id], references: [folios.id] }),
	translations: many(folioSubmissionTranslations),
	themes: many(folioSubmissionThemes)
}));

export const folioSubmissionTranslationsRelations = relations(
	folioSubmissionTranslations,
	({ one }) => ({
		submission: one(folioSubmissions, {
			fields: [folioSubmissionTranslations.submissionId],
			references: [folioSubmissions.id]
		})
	})
);

export const folioSubmissionThemesRelations = relations(folioSubmissionThemes, ({ one }) => ({
	submission: one(folioSubmissions, {
		fields: [folioSubmissionThemes.submissionId],
		references: [folioSubmissions.id]
	})
}));
