import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import {
	folioPrompts,
	folioRunMessages,
	folioRuns,
	folios,
	folioTranslations
} from '$lib/server/folio/schema';
import { originalMediaUrl } from '$lib/server/media';
import { contentLanguageFallbacks, type ContentLanguage } from '$lib/content-language';
import {
	parseLocalizedFolioOpening,
	type FolioOpening
} from '$lib/server/folio/experience/response';

export type ExperienceFolio = {
	id: string;
	title: string;
	backgroundUrl: string | null;
	bgmUrl: string | null;
	prompt: string;
	opening: FolioOpening | null;
};

const contextCompactionThreshold = 40;
const contextCompactionSize = 20;

type ContextMessage = {
	id: string | null;
	role: string;
	content: string;
	state: string | null;
};

function compactFolioContext(contextStates: string[], sourceMessages: ContextMessage[]) {
	const nextContextStates = [...contextStates];
	const archivedMessageIds: string[] = [];
	let messages = sourceMessages;

	while (messages.length >= contextCompactionThreshold) {
		const archivedMessages = messages.slice(0, contextCompactionSize);
		archivedMessageIds.push(
			...archivedMessages.flatMap((message) => (message.id ? [message.id] : []))
		);
		nextContextStates.push(
			...archivedMessages.flatMap((message) => (message.state ? [message.state] : []))
		);
		messages = messages.slice(contextCompactionSize);
	}

	return { contextStates: nextContextStates, archivedMessageIds, messages };
}

export async function getExperienceFolio(
	id: string,
	language: ContentLanguage,
	includeUnpublished = false
) {
	const fallbackLanguages = contentLanguageFallbacks(language);
	const folio = await db.query.folios.findFirst({
		where: includeUnpublished
			? eq(folios.id, id)
			: and(eq(folios.id, id), eq(folios.isPublic, true)),
		columns: { id: true, backgroundImage: true, bgm: true },
		with: {
			translations: {
				columns: { lang: true, title: true },
				where: (translation, { inArray }) => inArray(translation.lang, fallbackLanguages)
			},
			prompts: {
				columns: { content: true, opening: true },
				where: eq(folioPrompts.isActive, true),
				limit: 1
			}
		}
	});
	const translation = fallbackLanguages
		.map((candidate) => folio?.translations.find((item) => item.lang === candidate))
		.find(Boolean);
	const prompt = folio?.prompts[0];
	if (!folio || !translation || !prompt) return null;
	return {
		id: folio.id,
		title: translation.title,
		backgroundUrl: originalMediaUrl(folio.backgroundImage),
		bgmUrl: originalMediaUrl(folio.bgm),
		prompt: prompt.content,
		opening: parseLocalizedFolioOpening(prompt.opening, language)
	} satisfies ExperienceFolio;
}

export async function folioExperienceExists(id: string, includeUnpublished = false) {
	return Boolean(
		await db.query.folios.findFirst({
			where: includeUnpublished
				? eq(folios.id, id)
				: and(eq(folios.id, id), eq(folios.isPublic, true)),
			columns: { id: true }
		})
	);
}

export async function createFolioRun(userId: string, folio: ExperienceFolio) {
	return db.transaction(async (transaction) => {
		const [run] = await transaction
			.insert(folioRuns)
			.values({ userId, folioId: folio.id })
			.returning({ id: folioRuns.id });
		if (folio.opening) {
			await transaction.insert(folioRunMessages).values({
				userId,
				folioRunId: run.id,
				role: 'assistant',
				content: folio.opening.raw,
				state: folio.opening.state
			});
		}
		return run;
	});
}

export async function getFolioRun(userId: string, runId: string, folioId: string) {
	return db.query.folioRuns.findFirst({
		where: and(
			eq(folioRuns.id, runId),
			eq(folioRuns.userId, userId),
			eq(folioRuns.folioId, folioId)
		),
		columns: { id: true }
	});
}

function translationPriority(language: ContentLanguage) {
	const fallbackLanguages = contentLanguageFallbacks(language);
	return {
		fallbackLanguages,
		order: sql<number>`case ${sql.join(
			fallbackLanguages.map(
				(fallbackLanguage, index) =>
					sql`when ${folioTranslations.lang} = ${fallbackLanguage} then ${index}`
			),
			sql` `
		)} end`
	};
}

export async function getFolioRuns(userId: string, folioId: string) {
	const runSummaries = db
		.selectDistinctOn([folioRuns.id], {
			id: folioRuns.id,
			updatedAt: folioRuns.updatedAt,
			turnCount: sql<number>`count(${folioRunMessages.id}) over (partition by ${folioRuns.id})`
				.mapWith(Number)
				.as('turn_count'),
			state: folioRunMessages.state
		})
		.from(folioRuns)
		.leftJoin(
			folioRunMessages,
			and(eq(folioRunMessages.folioRunId, folioRuns.id), eq(folioRunMessages.role, 'assistant'))
		)
		.where(and(eq(folioRuns.userId, userId), eq(folioRuns.folioId, folioId)))
		.orderBy(folioRuns.id, desc(folioRunMessages.createdAt), desc(folioRunMessages.id))
		.as('run_summaries');

	return db.select().from(runSummaries).orderBy(desc(runSummaries.updatedAt));
}

export async function getLatestFolioRunsByFolio(userId: string, language: ContentLanguage) {
	const latestRuns = db
		.selectDistinctOn([folioRuns.folioId], {
			id: folioRuns.id,
			folioId: folioRuns.folioId,
			coverImage: folios.coverImage,
			updatedAt: folioRuns.updatedAt
		})
		.from(folioRuns)
		.innerJoin(folios, eq(folios.id, folioRuns.folioId))
		.where(eq(folioRuns.userId, userId))
		.orderBy(folioRuns.folioId, desc(folioRuns.updatedAt), desc(folioRuns.id))
		.as('latest_folio_runs');
	const translation = translationPriority(language);
	const localizedTitle = db
		.select({ title: folioTranslations.title })
		.from(folioTranslations)
		.where(
			and(
				eq(folioTranslations.folioId, latestRuns.folioId),
				inArray(folioTranslations.lang, translation.fallbackLanguages)
			)
		)
		.orderBy(translation.order)
		.limit(1)
		.as('localized_folio_title');

	const latestRunSummaries = db
		.selectDistinctOn([latestRuns.id], {
			id: latestRuns.id,
			folioId: latestRuns.folioId,
			title: localizedTitle.title,
			coverImage: latestRuns.coverImage,
			updatedAt: latestRuns.updatedAt,
			turnCount: sql<number>`count(${folioRunMessages.id}) over (partition by ${latestRuns.id})`
				.mapWith(Number)
				.as('turn_count'),
			state: folioRunMessages.state
		})
		.from(latestRuns)
		.innerJoinLateral(localizedTitle, sql`true`)
		.leftJoin(
			folioRunMessages,
			and(eq(folioRunMessages.folioRunId, latestRuns.id), eq(folioRunMessages.role, 'assistant'))
		)
		.orderBy(latestRuns.id, desc(folioRunMessages.createdAt), desc(folioRunMessages.id))
		.as('latest_folio_run_summaries');

	return db
		.select()
		.from(latestRunSummaries)
		.orderBy(desc(latestRunSummaries.updatedAt), desc(latestRunSummaries.id));
}

export async function getFolioRunWithMessages(userId: string, runId: string, folioId: string) {
	return db.query.folioRuns.findFirst({
		where: and(
			eq(folioRuns.id, runId),
			eq(folioRuns.userId, userId),
			eq(folioRuns.folioId, folioId)
		),
		columns: { id: true },
		with: {
			messages: {
				columns: { id: true, role: true, content: true },
				orderBy: [asc(folioRunMessages.createdAt), asc(folioRunMessages.id)]
			}
		}
	});
}

export async function getLatestFolioRunWithMessages(userId: string, folioId: string) {
	return db.query.folioRuns.findFirst({
		where: and(eq(folioRuns.userId, userId), eq(folioRuns.folioId, folioId)),
		columns: { id: true },
		with: {
			messages: {
				columns: { id: true, role: true, content: true },
				orderBy: [asc(folioRunMessages.createdAt), asc(folioRunMessages.id)]
			}
		},
		orderBy: [desc(folioRuns.updatedAt)]
	});
}

export async function getFolioRunContext(userId: string, runId: string, userContent?: string) {
	const [run] = await db
		.select({ contextStates: folioRuns.contextStates })
		.from(folioRuns)
		.where(and(eq(folioRuns.id, runId), eq(folioRuns.userId, userId)));
	if (!run) throw new Error('Folio run not found');

	const messages: ContextMessage[] = await db
		.select({
			id: folioRunMessages.id,
			role: folioRunMessages.role,
			content: folioRunMessages.content,
			state: folioRunMessages.state
		})
		.from(folioRunMessages)
		.where(
			and(
				eq(folioRunMessages.userId, userId),
				eq(folioRunMessages.folioRunId, runId),
				eq(folioRunMessages.isContextActive, true)
			)
		)
		.orderBy(asc(folioRunMessages.createdAt), asc(folioRunMessages.id));

	if (userContent) {
		messages.push({ id: null, role: 'user', content: userContent, state: null });
	}
	const context = compactFolioContext(run.contextStates, messages);
	return {
		contextStates: context.contextStates,
		messages: context.messages.map(({ role, content }) => ({
			role: role as 'user' | 'assistant',
			content
		}))
	};
}

export async function completeFolioRunTurn(
	userId: string,
	runId: string,
	assistantContent: string,
	assistantState: string,
	userContent?: string
) {
	await db.transaction(async (transaction) => {
		const [run] = await transaction
			.select({ contextStates: folioRuns.contextStates })
			.from(folioRuns)
			.where(and(eq(folioRuns.id, runId), eq(folioRuns.userId, userId)))
			.for('update');
		if (!run) throw new Error('Folio run not found');

		const completedAt = new Date();
		if (userContent) {
			await transaction.insert(folioRunMessages).values({
				userId,
				folioRunId: runId,
				role: 'user',
				content: userContent,
				createdAt: completedAt
			});
		}
		await transaction.insert(folioRunMessages).values({
			userId,
			folioRunId: runId,
			role: 'assistant',
			content: assistantContent,
			state: assistantState,
			createdAt: userContent ? new Date(completedAt.getTime() + 1) : completedAt
		});

		const messages: ContextMessage[] = await transaction
			.select({
				id: folioRunMessages.id,
				role: folioRunMessages.role,
				content: folioRunMessages.content,
				state: folioRunMessages.state
			})
			.from(folioRunMessages)
			.where(
				and(
					eq(folioRunMessages.userId, userId),
					eq(folioRunMessages.folioRunId, runId),
					eq(folioRunMessages.isContextActive, true)
				)
			)
			.orderBy(asc(folioRunMessages.createdAt), asc(folioRunMessages.id));
		const context = compactFolioContext(run.contextStates, messages);

		if (context.archivedMessageIds.length > 0) {
			await transaction
				.update(folioRunMessages)
				.set({ isContextActive: false })
				.where(inArray(folioRunMessages.id, context.archivedMessageIds));
		}
		await transaction
			.update(folioRuns)
			.set({ contextStates: context.contextStates, updatedAt: completedAt })
			.where(and(eq(folioRuns.id, runId), eq(folioRuns.userId, userId)));
	});
}

export async function deleteFolioRun(userId: string, runId: string) {
	await db.delete(folioRuns).where(and(eq(folioRuns.id, runId), eq(folioRuns.userId, userId)));
}
