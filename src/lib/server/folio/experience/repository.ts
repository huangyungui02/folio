import { and, asc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { folioPrompts, folioRunMessages, folioRuns, folios } from '$lib/server/folio/schema';
import { contentLanguageFallbacks, type ContentLanguage } from '$lib/content-language';

export type ExperienceFolio = {
	id: string;
	title: string;
	prompt: string;
};

export async function getExperienceFolio(id: string, language: ContentLanguage) {
	const folio = await db.query.folios.findFirst({
		where: and(eq(folios.id, id), eq(folios.isPublic, true)),
		with: {
			translations: true,
			prompts: { where: eq(folioPrompts.isActive, true) }
		}
	});
	const translation = contentLanguageFallbacks(language)
		.map((candidate) => folio?.translations.find((item) => item.lang === candidate))
		.find(Boolean);
	const prompt = folio?.prompts[0];
	if (!folio || !translation || !prompt) return null;
	return {
		id: folio.id,
		title: translation.title,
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
		)
	});
}

export async function getFolioRunMessages(userId: string, runId: string) {
	return db.query.folioRunMessages.findMany({
		where: and(eq(folioRunMessages.userId, userId), eq(folioRunMessages.folioRunId, runId)),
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

export async function touchFolioRun(userId: string, runId: string) {
	await db
		.update(folioRuns)
		.set({ updatedAt: new Date() })
		.where(and(eq(folioRuns.id, runId), eq(folioRuns.userId, userId)));
}

export async function deleteFolioRun(userId: string, runId: string) {
	await db.delete(folioRuns).where(and(eq(folioRuns.id, runId), eq(folioRuns.userId, userId)));
}
