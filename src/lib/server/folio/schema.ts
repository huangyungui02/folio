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
import { users } from '$lib/server/auth/schema';
import type { ContentLanguage } from '$lib/content-language';

const createdAt = timestamp('created_at', { withTimezone: true }).defaultNow().notNull();
const updatedAt = timestamp('updated_at', { withTimezone: true })
	.defaultNow()
	.$onUpdate(() => new Date())
	.notNull();

export const soulers = pgTable(
	'soulers',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		wikiId: varchar('wiki_id', { length: 32 }),
		checked: boolean('checked').default(false).notNull(),
		avatar: text('avatar'),
		createdAt,
		updatedAt
	},
	(table) => [
		index('idx_soulers_wiki_id').on(table.wikiId),
		uniqueIndex('idx_soulers_wiki_id_unique')
			.on(table.wikiId)
			.where(sql`${table.wikiId} is not null`),
		index('idx_soulers_checked_true_updated_at_desc')
			.on(table.updatedAt)
			.where(sql`${table.checked} = true`)
	]
);

export const soulerAliases = pgTable(
	'souler_aliases',
	{
		soulerId: uuid('souler_id')
			.notNull()
			.references(() => soulers.id, { onDelete: 'cascade' }),
		alias: varchar('alias', { length: 128 }).notNull(),
		createdAt
	},
	(table) => [
		index('idx_souler_aliases_souler_id').on(table.soulerId),
		uniqueIndex('souler_aliases_alias_unique').on(table.alias)
	]
);

export const soulerTranslations = pgTable(
	'souler_translations',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		soulerId: uuid('souler_id')
			.notNull()
			.references(() => soulers.id, { onDelete: 'cascade' }),
		lang: varchar('lang', { length: 16 }).$type<ContentLanguage>().notNull(),
		name: varchar('name', { length: 64 }).notNull(),
		introduction: text('introduction'),
		createdAt,
		updatedAt
	},
	(table) => [
		uniqueIndex('souler_translations_souler_lang_unique').on(table.soulerId, table.lang),
		index('idx_souler_translations_lang_name').on(table.lang, table.name)
	]
);

export const folios = pgTable(
	'folios',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
		soulerId: uuid('souler_id').references(() => soulers.id, { onDelete: 'set null' }),
		primaryLocale: varchar('primary_locale', { length: 16 }).$type<ContentLanguage>().notNull(),
		imageLandscape: text('image_landscape'),
		imagePortrait: text('image_portrait'),
		bgm: text('bgm'),
		featured: boolean('featured').default(false).notNull(),
		isPublic: boolean('is_public').default(false).notNull(),
		createdAt,
		updatedAt
	},
	(table) => [
		index('idx_folios_user_id').on(table.userId),
		index('idx_folios_souler_id').on(table.soulerId),
		index('idx_folios_public_featured_created_at')
			.on(table.featured, table.createdAt)
			.where(sql`${table.isPublic} = true`)
	]
);

export const folioTranslations = pgTable(
	'folio_translations',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		folioId: uuid('folio_id')
			.notNull()
			.references(() => folios.id, { onDelete: 'cascade' }),
		lang: varchar('lang', { length: 16 }).$type<ContentLanguage>().notNull(),
		title: varchar('title', { length: 128 }).notNull(),
		subtitle: text('subtitle').notNull(),
		introduction: text('introduction').notNull(),
		createdAt,
		updatedAt
	},
	(table) => [
		uniqueIndex('folio_translations_folio_lang_unique').on(table.folioId, table.lang),
		index('idx_folio_translations_lang_title').on(table.lang, table.title)
	]
);

export const themes = pgTable(
	'themes',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		key: varchar('key', { length: 64 }).notNull(),
		createdAt,
		updatedAt
	},
	(table) => [uniqueIndex('themes_key_unique').on(table.key)]
);

export const themeTranslations = pgTable(
	'themes_translations',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		themeId: uuid('theme_id')
			.notNull()
			.references(() => themes.id, { onDelete: 'cascade' }),
		lang: varchar('lang', { length: 16 }).$type<ContentLanguage>().notNull(),
		name: varchar('name', { length: 128 }).notNull(),
		createdAt,
		updatedAt
	},
	(table) => [
		uniqueIndex('themes_translations_theme_lang_unique').on(table.themeId, table.lang),
		index('idx_themes_translations_lang_name').on(table.lang, table.name)
	]
);

export const folioThemes = pgTable(
	'folio_themes',
	{
		folioId: uuid('folio_id')
			.notNull()
			.references(() => folios.id, { onDelete: 'cascade' }),
		themeId: uuid('theme_id')
			.notNull()
			.references(() => themes.id, { onDelete: 'cascade' }),
		sortOrder: integer('sort_order').default(0).notNull(),
		createdAt
	},
	(table) => [
		primaryKey({ columns: [table.folioId, table.themeId] }),
		index('idx_folio_themes_folio_sort').on(table.folioId, table.sortOrder),
		index('idx_folio_themes_theme_id').on(table.themeId)
	]
);

export const folioPrompts = pgTable(
	'folio_prompts',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		folioId: uuid('folio_id')
			.notNull()
			.references(() => folios.id, { onDelete: 'cascade' }),
		instructions: text('instructions').notNull(),
		version: integer('version').default(1).notNull(),
		isActive: boolean('is_active').default(true).notNull(),
		createdAt,
		updatedAt
	},
	(table) => [
		check('folio_prompts_version_check', sql`${table.version} > 0`),
		uniqueIndex('folio_prompts_folio_version_unique').on(table.folioId, table.version),
		uniqueIndex('idx_folio_prompts_one_active_per_folio')
			.on(table.folioId)
			.where(sql`${table.isActive} = true`)
	]
);

export const folioRuns = pgTable(
	'folio_runs',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		folioId: uuid('folio_id')
			.notNull()
			.references(() => folios.id, { onDelete: 'cascade' }),
		contextStates: text('context_states')
			.array()
			.default(sql`'{}'::text[]`)
			.notNull(),
		createdAt,
		updatedAt
	},
	(table) => [
		index('idx_folio_runs_user_folio_updated_at').on(table.userId, table.folioId, table.updatedAt),
		index('idx_folio_runs_user_updated_at').on(table.userId, table.updatedAt)
	]
);

export const folioRunMessages = pgTable(
	'folio_run_messages',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		folioRunId: uuid('folio_run_id')
			.notNull()
			.references(() => folioRuns.id, { onDelete: 'cascade' }),
		role: text('role').notNull(),
		content: text('content').notNull(),
		state: text('state'),
		isContextActive: boolean('is_context_active').default(true).notNull(),
		createdAt
	},
	(table) => [
		check('folio_run_messages_role_check', sql`${table.role} in ('user', 'assistant')`),
		check(
			'folio_run_messages_state_check',
			sql`(${table.role} = 'assistant' and ${table.state} is not null)
				or (${table.role} = 'user' and ${table.state} is null)`
		),
		index('idx_folio_run_messages_user_run_created').on(
			table.userId,
			table.folioRunId,
			table.createdAt
		),
		index('idx_folio_run_messages_active_context')
			.on(table.userId, table.folioRunId, table.createdAt, table.id)
			.where(sql`${table.isContextActive} = true`),
		index('idx_folio_run_messages_run_id').on(table.folioRunId, table.createdAt)
	]
);

export const soulersRelations = relations(soulers, ({ many }) => ({
	aliases: many(soulerAliases),
	translations: many(soulerTranslations),
	folios: many(folios)
}));

export const soulerAliasesRelations = relations(soulerAliases, ({ one }) => ({
	souler: one(soulers, { fields: [soulerAliases.soulerId], references: [soulers.id] })
}));

export const soulerTranslationsRelations = relations(soulerTranslations, ({ one }) => ({
	souler: one(soulers, { fields: [soulerTranslations.soulerId], references: [soulers.id] })
}));

export const foliosRelations = relations(folios, ({ one, many }) => ({
	user: one(users, { fields: [folios.userId], references: [users.id] }),
	souler: one(soulers, { fields: [folios.soulerId], references: [soulers.id] }),
	translations: many(folioTranslations),
	themes: many(folioThemes),
	prompts: many(folioPrompts),
	runs: many(folioRuns)
}));

export const folioTranslationsRelations = relations(folioTranslations, ({ one }) => ({
	folio: one(folios, { fields: [folioTranslations.folioId], references: [folios.id] })
}));

export const themesRelations = relations(themes, ({ many }) => ({
	translations: many(themeTranslations),
	folios: many(folioThemes)
}));

export const themeTranslationsRelations = relations(themeTranslations, ({ one }) => ({
	theme: one(themes, { fields: [themeTranslations.themeId], references: [themes.id] })
}));

export const folioThemesRelations = relations(folioThemes, ({ one }) => ({
	folio: one(folios, { fields: [folioThemes.folioId], references: [folios.id] }),
	theme: one(themes, { fields: [folioThemes.themeId], references: [themes.id] })
}));

export const folioPromptsRelations = relations(folioPrompts, ({ one }) => ({
	folio: one(folios, { fields: [folioPrompts.folioId], references: [folios.id] })
}));

export const folioRunsRelations = relations(folioRuns, ({ one, many }) => ({
	user: one(users, { fields: [folioRuns.userId], references: [users.id] }),
	folio: one(folios, { fields: [folioRuns.folioId], references: [folios.id] }),
	messages: many(folioRunMessages)
}));

export const folioRunMessagesRelations = relations(folioRunMessages, ({ one }) => ({
	user: one(users, { fields: [folioRunMessages.userId], references: [users.id] }),
	folioRun: one(folioRuns, { fields: [folioRunMessages.folioRunId], references: [folioRuns.id] })
}));
