import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { folioPrompts, folioRunMessages, folioRuns, folios } from '$lib/server/folio/schema';
import { originalMediaUrl } from '$lib/server/media';
import { contentLanguageFallbacks, type ContentLanguage } from '$lib/content-language';

export type ExperienceFolio = {
	id: string;
	title: string;
	coverUrl: string | null;
	prompt: string;
};

export async function getExperienceFolio(id: string, language: ContentLanguage) {
	const fallbackLanguages = contentLanguageFallbacks(language);
	const folio = await db.query.folios.findFirst({
		where: and(eq(folios.id, id), eq(folios.isPublic, true)),
		columns: { id: true, coverImage: true },
		with: {
			translations: {
				columns: { lang: true, title: true },
				where: (translation, { inArray }) => inArray(translation.lang, fallbackLanguages)
			},
			prompts: {
				columns: { content: true },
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
		coverUrl: originalMediaUrl(folio.coverImage),
		prompt: prompt.content
	} satisfies ExperienceFolio;
}

export async function createFolioRun(userId: string, folio: ExperienceFolio) {
	const [run] = await db
		.insert(folioRuns)
		.values({ userId, folioId: folio.id, title: folio.title })
		.returning({ id: folioRuns.id });
	return run;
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

export async function getFolioRuns(userId: string, folioId?: string) {
	const runSummaries = db
		.selectDistinctOn([folioRuns.id], {
			id: folioRuns.id,
			folioId: folioRuns.folioId,
			title: folioRuns.title,
			coverImage: folios.coverImage,
			updatedAt: folioRuns.updatedAt,
			turnCount: sql<number>`count(${folioRunMessages.id}) over (partition by ${folioRuns.id})`
				.mapWith(Number)
				.as('turn_count'),
			state: folioRunMessages.state
		})
		.from(folioRuns)
		.innerJoin(folios, eq(folios.id, folioRuns.folioId))
		.leftJoin(
			folioRunMessages,
			and(eq(folioRunMessages.folioRunId, folioRuns.id), eq(folioRunMessages.role, 'assistant'))
		)
		.where(and(eq(folioRuns.userId, userId), folioId ? eq(folioRuns.folioId, folioId) : undefined))
		.orderBy(folioRuns.id, desc(folioRunMessages.createdAt), desc(folioRunMessages.id))
		.as('run_summaries');

	return db.select().from(runSummaries).orderBy(desc(runSummaries.updatedAt));
}

export async function getLatestFolioRunsByFolio(userId: string) {
	const latestRuns = db
		.selectDistinctOn([folioRuns.folioId], {
			id: folioRuns.id,
			folioId: folioRuns.folioId,
			title: folioRuns.title,
			coverImage: folios.coverImage,
			updatedAt: folioRuns.updatedAt
		})
		.from(folioRuns)
		.innerJoin(folios, eq(folios.id, folioRuns.folioId))
		.where(eq(folioRuns.userId, userId))
		.orderBy(folioRuns.folioId, desc(folioRuns.updatedAt), desc(folioRuns.id))
		.as('latest_folio_runs');

	const latestRunSummaries = db
		.selectDistinctOn([latestRuns.id], {
			id: latestRuns.id,
			folioId: latestRuns.folioId,
			title: latestRuns.title,
			coverImage: latestRuns.coverImage,
			updatedAt: latestRuns.updatedAt,
			turnCount: sql<number>`count(${folioRunMessages.id}) over (partition by ${latestRuns.id})`
				.mapWith(Number)
				.as('turn_count'),
			state: folioRunMessages.state
		})
		.from(latestRuns)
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
				orderBy: [asc(folioRunMessages.createdAt)]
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
				orderBy: [asc(folioRunMessages.createdAt)]
			}
		},
		orderBy: [desc(folioRuns.updatedAt)]
	});
}

export async function getFolioRunMessages(userId: string, runId: string) {
	return db.query.folioRunMessages.findMany({
		where: and(eq(folioRunMessages.userId, userId), eq(folioRunMessages.folioRunId, runId)),
		columns: { role: true, content: true },
		orderBy: [asc(folioRunMessages.createdAt)]
	});
}

export async function addFolioRunMessage(
	userId: string,
	runId: string,
	role: 'user' | 'assistant',
	content: string
) {
	const [message] = await db
		.insert(folioRunMessages)
		.values({ userId, folioRunId: runId, role, content })
		.returning({ id: folioRunMessages.id, createdAt: folioRunMessages.createdAt });
	return message;
}

export async function addAssistantFolioRunMessage(
	userId: string,
	runId: string,
	content: string,
	state: string
) {
	await db.transaction(async (transaction) => {
		await transaction
			.insert(folioRunMessages)
			.values({ userId, folioRunId: runId, role: 'assistant', content, state });
		await transaction
			.update(folioRuns)
			.set({ updatedAt: new Date() })
			.where(and(eq(folioRuns.id, runId), eq(folioRuns.userId, userId)));
	});
}

export async function deleteFolioRunMessage(userId: string, runId: string, messageId: string) {
	await db
		.delete(folioRunMessages)
		.where(
			and(
				eq(folioRunMessages.id, messageId),
				eq(folioRunMessages.userId, userId),
				eq(folioRunMessages.folioRunId, runId)
			)
		);
}

export async function deleteFolioRun(userId: string, runId: string) {
	await db.delete(folioRuns).where(and(eq(folioRuns.id, runId), eq(folioRuns.userId, userId)));
}
