import { m } from '$lib/paraglide/messages';
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import {
	CONTENT_LANGUAGES,
	contentLanguageSchema,
	REQUIRED_CONTENT_LANGUAGES,
	type ContentLanguage
} from '$lib/content-language';
import { db } from '$lib/server/db';
import { users } from '$lib/server/auth/schema';
import { localeNames } from '$lib/language';
import {
	folioPrompts,
	folios,
	folioThemes,
	folioTranslations,
	soulers,
	themes
} from '$lib/server/folio/schema';
import { deleteMedia, originalMediaUrl, uploadMedia } from '$lib/server/media';
import {
	folioSubmissions,
	type FolioPreReviewMessage,
	type FolioSubmissionTranslations
} from './schema';

export class SubmissionError extends Error {
	constructor(
		message: string,
		readonly status = 400
	) {
		super(message);
	}
}

export class SubmissionQueueError extends SubmissionError {
	constructor(readonly submissionId: string) {
		super(m.submission_retry(), 503);
	}
}

type FolioReviewQueue = Pick<Queue<FolioPreReviewMessage>, 'send'>;

const instructionsSchema = z.string().trim().min(1).max(10_000);
const relatedPersonSchema = z
	.string()
	.trim()
	.max(128)
	.transform((value) => value || null);
const draftTranslationSchema = z.object({
	lang: contentLanguageSchema,
	title: z.string().trim().max(128),
	subtitle: z.string().trim().max(500),
	introduction: z.string().trim().max(20_000)
});

export type DraftTranslation = z.infer<typeof draftTranslationSchema>;
export type DraftInput = {
	primaryLocale: ContentLanguage;
	instructions: string;
	relatedPerson: string;
	removeImagePortrait: boolean;
	removeBgm: boolean;
	themes: string[];
	translations: DraftTranslation[];
};

export type SubmissionFiles = {
	imageLandscape: File | null;
	imagePortrait: File | null;
	bgm: File | null;
};

type UploadedSubmissionFiles = Partial<Record<keyof SubmissionFiles, string>>;

const FIRST_APPROVAL_REWARD_CREDITS = 100;
export const SUBMISSION_TEST_CONFIG = { initialMessage: '开始', maxTurns: 20 } as const;

function normalizeThemes(values: string[]) {
	const result: string[] = [];
	const seen = new Set<string>();
	for (const raw of values) {
		const name = raw.trim();
		if (!name) continue;
		if (Array.from(name).length > 128) throw new SubmissionError(m.submission_theme_too_long());
		const key = name.toLocaleLowerCase();
		if (!seen.has(key)) {
			seen.add(key);
			result.push(name);
		}
	}
	if (result.length > 3) throw new SubmissionError(m.submission_too_many_themes());
	return result;
}

function normalizeDraft(input: DraftInput) {
	const primaryLocale = contentLanguageSchema.safeParse(input.primaryLocale);
	if (!primaryLocale.success) throw new SubmissionError(m.submission_invalid_locale());

	const translations: FolioSubmissionTranslations = {};
	for (const value of input.translations) {
		const parsed = draftTranslationSchema.safeParse(value);
		if (!parsed.success) throw new SubmissionError(m.submission_invalid_translation());
		const { lang, ...translation } = parsed.data;
		if (Object.values(translation).every((field) => !field)) continue;
		translations[lang] = translation;
	}
	const normalizedThemes = normalizeThemes(input.themes);

	const instructions = instructionsSchema.or(z.literal('')).safeParse(input.instructions.trim());
	const relatedPerson = relatedPersonSchema.safeParse(input.relatedPerson);
	if (!instructions.success) {
		throw new SubmissionError(m.submission_instructions_too_long());
	}
	if (!relatedPerson.success) throw new SubmissionError(m.submission_person_too_long());

	return {
		primaryLocale: primaryLocale.data,
		instructions: instructions.data,
		relatedPerson: relatedPerson.data,
		removeImagePortrait: input.removeImagePortrait,
		removeBgm: input.removeBgm,
		themes: normalizedThemes,
		translations
	};
}

export function assertSubmissionReady(submission: {
	primaryLocale: ContentLanguage;
	translations: FolioSubmissionTranslations;
	themes: string[];
	instructions: string;
	imageLandscape: string | null | undefined;
}) {
	const primary = submission.translations[submission.primaryLocale];
	if (!primary || !primary.title || !primary.subtitle || !primary.introduction) {
		throw new SubmissionError(
			m.submission_incomplete_primary({ language: localeNames[submission.primaryLocale] })
		);
	}
	for (const lang of CONTENT_LANGUAGES) {
		const translation = submission.translations[lang];
		if (!translation) continue;
		const fields = [translation.title, translation.subtitle, translation.introduction];
		if (fields.some(Boolean) && !fields.every(Boolean)) {
			throw new SubmissionError(m.submission_incomplete_language({ language: localeNames[lang] }));
		}
	}
	if (submission.themes.length < 1 || submission.themes.length > 3) {
		throw new SubmissionError(m.submission_themes_required());
	}
	if (!submission.imageLandscape) throw new SubmissionError(m.submission_landscape_required());
	if (!submission.instructions) throw new SubmissionError(m.submission_instructions_required());
}

function withMediaUrls<
	T extends { imageLandscape: string | null; imagePortrait: string | null; bgm: string | null }
>(value: T) {
	return {
		...value,
		imageLandscapeUrl: originalMediaUrl(value.imageLandscape),
		imagePortraitUrl: originalMediaUrl(value.imagePortrait),
		bgmUrl: originalMediaUrl(value.bgm)
	};
}

export async function getUserSubmissions(userId: string) {
	const rows = await db.query.folioSubmissions.findMany({
		where: eq(folioSubmissions.userId, userId),
		with: {
			folio: { columns: { isPublic: true } }
		},
		orderBy: [desc(folioSubmissions.updatedAt)]
	});
	return rows.map(withMediaUrls);
}

export async function getUserSubmission(userId: string, id: string) {
	const row = await db.query.folioSubmissions.findFirst({
		where: and(eq(folioSubmissions.id, id), eq(folioSubmissions.userId, userId)),
		with: {
			folio: { columns: { isPublic: true } }
		}
	});
	return row ? withMediaUrls(row) : null;
}

export async function getSubmissionTestDefinition(userId: string, id: string) {
	const submission = await getUserSubmission(userId, id);
	if (!submission) return null;
	assertSubmissionReady(submission);
	const translation = submission.translations[submission.primaryLocale];
	if (!translation) throw new SubmissionError(m.submission_missing_primary());
	return {
		id: submission.id,
		language: submission.primaryLocale,
		folio: {
			title: translation.title,
			subtitle: translation.subtitle,
			introduction: translation.introduction,
			instructions: submission.instructions
		},
		imageLandscapeUrl: submission.imageLandscapeUrl,
		imagePortraitUrl: submission.imagePortraitUrl,
		bgmUrl: submission.bgmUrl
	};
}

export async function createSubmission(
	bucket: R2Bucket,
	reviewQueue: FolioReviewQueue | null,
	userId: string,
	input: DraftInput,
	files: SubmissionFiles,
	submit: boolean
) {
	const draft = normalizeDraft(input);
	const id = crypto.randomUUID();
	const uploads: UploadedSubmissionFiles = {};

	try {
		for (const [field, kind] of [
			['imageLandscape', 'cover'],
			['imagePortrait', 'background'],
			['bgm', 'bgm']
		] as const) {
			const file = files[field];
			if (file) uploads[field] = (await uploadMedia(bucket, kind, id, file)).key;
		}

		if (submit) {
			assertSubmissionReady({
				...draft,
				imageLandscape: uploads.imageLandscape
			});
		}

		await db.insert(folioSubmissions).values({
			id,
			userId,
			primaryLocale: draft.primaryLocale,
			translations: draft.translations,
			themes: draft.themes,
			instructions: draft.instructions,
			relatedPerson: draft.relatedPerson,
			imageLandscape: uploads.imageLandscape,
			imagePortrait: uploads.imagePortrait,
			bgm: uploads.bgm,
			status: 'draft'
		});
	} catch (error) {
		await Promise.allSettled(Object.values(uploads).map((key) => deleteMedia(bucket, key)));
		throw error;
	}

	if (submit) {
		try {
			if (!reviewQueue) throw new SubmissionError(m.submission_retry(), 500);
			await submitForReview(reviewQueue, userId, id);
		} catch (error) {
			if (error instanceof SubmissionQueueError) throw error;
			await db
				.delete(folioSubmissions)
				.where(eq(folioSubmissions.id, id))
				.catch(() => undefined);
			await Promise.allSettled(Object.values(uploads).map((key) => deleteMedia(bucket, key)));
			throw error;
		}
	}

	return id;
}

async function isMediaReferenced(key: string) {
	const [formal, submission] = await Promise.all([
		db
			.select({ id: folios.id })
			.from(folios)
			.where(or(eq(folios.imageLandscape, key), eq(folios.imagePortrait, key), eq(folios.bgm, key)))
			.limit(1),
		db
			.select({ id: folioSubmissions.id })
			.from(folioSubmissions)
			.where(
				or(
					eq(folioSubmissions.imageLandscape, key),
					eq(folioSubmissions.imagePortrait, key),
					eq(folioSubmissions.bgm, key)
				)
			)
			.limit(1)
	]);
	return Boolean(formal.length || submission.length);
}

async function deleteIfUnreferenced(bucket: R2Bucket, key: string | null | undefined) {
	if (key && !(await isMediaReferenced(key))) await deleteMedia(bucket, key);
}

async function cleanupUnreferenced(bucket: R2Bucket, keys: Array<string | null | undefined>) {
	const results = await Promise.allSettled(keys.map((key) => deleteIfUnreferenced(bucket, key)));
	for (const result of results) {
		if (result.status === 'rejected')
			console.error('Unused submission media cleanup failed', result.reason);
	}
}

export async function saveSubmissionDraft(
	bucket: R2Bucket,
	userId: string,
	id: string,
	input: DraftInput,
	files: SubmissionFiles,
	requireComplete = false
) {
	const draft = normalizeDraft(input);
	const existing = await db.query.folioSubmissions.findFirst({
		where: and(eq(folioSubmissions.id, id), eq(folioSubmissions.userId, userId))
	});
	if (!existing) throw new SubmissionError(m.submission_not_found(), 404);
	if (existing.status !== 'draft') throw new SubmissionError(m.submission_locked(), 409);

	const uploads: UploadedSubmissionFiles = {};
	try {
		for (const [field, kind] of [
			['imageLandscape', 'cover'],
			['imagePortrait', 'background'],
			['bgm', 'bgm']
		] as const) {
			const file = files[field];
			if (file) uploads[field] = (await uploadMedia(bucket, kind, id, file)).key;
		}
		if (requireComplete) {
			assertSubmissionReady({
				...draft,
				imageLandscape: uploads.imageLandscape ?? existing.imageLandscape
			});
		}

		await db.transaction(async (tx) => {
			const current = await tx.query.folioSubmissions.findFirst({
				where: and(eq(folioSubmissions.id, id), eq(folioSubmissions.userId, userId))
			});
			if (!current) throw new SubmissionError(m.submission_not_found(), 404);
			if (current.status !== 'draft') throw new SubmissionError(m.submission_locked(), 409);

			const updated = await tx
				.update(folioSubmissions)
				.set({
					primaryLocale: draft.primaryLocale,
					translations: draft.translations,
					themes: draft.themes,
					instructions: draft.instructions,
					relatedPerson: draft.relatedPerson,
					status: 'draft',
					...(uploads.imageLandscape ? { imageLandscape: uploads.imageLandscape } : {}),
					...(uploads.imagePortrait ? { imagePortrait: uploads.imagePortrait } : {}),
					...(!uploads.imagePortrait && draft.removeImagePortrait ? { imagePortrait: null } : {}),
					...(uploads.bgm ? { bgm: uploads.bgm } : {}),
					...(!uploads.bgm && draft.removeBgm ? { bgm: null } : {})
				})
				.where(
					and(
						eq(folioSubmissions.id, id),
						eq(folioSubmissions.userId, userId),
						eq(folioSubmissions.status, 'draft')
					)
				)
				.returning({ id: folioSubmissions.id });
			if (!updated.length) throw new SubmissionError(m.submission_state_changed(), 409);
		});
	} catch (error) {
		await Promise.allSettled(Object.values(uploads).map((key) => deleteMedia(bucket, key)));
		throw error;
	}

	await cleanupUnreferenced(
		bucket,
		(
			[
				['imageLandscape', existing.imageLandscape],
				['imagePortrait', existing.imagePortrait],
				['bgm', existing.bgm]
			] as const
		)
			.filter(
				([field]) =>
					uploads[field] ||
					(field === 'imagePortrait' && draft.removeImagePortrait) ||
					(field === 'bgm' && draft.removeBgm)
			)
			.map(([, key]) => key)
	);
}

async function enqueuePreReview(reviewQueue: FolioReviewQueue, message: FolioPreReviewMessage) {
	try {
		await reviewQueue.send(message);
	} catch (error) {
		console.error(
			JSON.stringify({
				event: 'folio_pre_review_enqueue_failed',
				submissionId: message.submissionId,
				reviewRevision: message.reviewRevision,
				error: error instanceof Error ? { name: error.name, message: error.message } : String(error)
			})
		);
		const reverted = await db
			.update(folioSubmissions)
			.set({ status: 'draft', submittedAt: null })
			.where(
				and(
					eq(folioSubmissions.id, message.submissionId),
					eq(folioSubmissions.status, 'pre_review'),
					eq(folioSubmissions.reviewRevision, message.reviewRevision)
				)
			)
			.returning({ id: folioSubmissions.id });
		if (!reverted.length) {
			throw new SubmissionError(m.submission_state_changed(), 409);
		}
		throw new SubmissionQueueError(message.submissionId);
	}
}

export async function submitForReview(reviewQueue: FolioReviewQueue, userId: string, id: string) {
	const result = await db.transaction(async (tx) => {
		const [submission] = await tx
			.select()
			.from(folioSubmissions)
			.where(and(eq(folioSubmissions.id, id), eq(folioSubmissions.userId, userId)))
			.for('update')
			.limit(1);
		if (!submission) throw new SubmissionError(m.submission_not_found(), 404);
		if (submission.status !== 'draft') {
			throw new SubmissionError(m.submission_cannot_submit(), 409);
		}
		assertSubmissionReady(submission);
		const formal = await tx.query.folios.findFirst({
			where: eq(folios.id, id),
			columns: { id: true }
		});
		const reviewRevision = submission.reviewRevision + 1;
		const status = formal ? ('submitted' as const) : ('pre_review' as const);

		const updated = await tx
			.update(folioSubmissions)
			.set({
				status,
				reviewRevision,
				submittedAt: new Date(),
				reviewedAt: null,
				reviewMessage: null
			})
			.where(
				and(
					eq(folioSubmissions.id, id),
					eq(folioSubmissions.userId, userId),
					eq(folioSubmissions.status, 'draft')
				)
			)
			.returning({ id: folioSubmissions.id });
		if (!updated.length) throw new SubmissionError(m.submission_state_changed(), 409);
		return { status, reviewRevision };
	});

	if (result.status === 'pre_review') {
		await enqueuePreReview(reviewQueue, {
			submissionId: id,
			reviewRevision: result.reviewRevision
		});
	}
	return result;
}

export async function startEditing(userId: string, id: string) {
	const updated = await db
		.update(folioSubmissions)
		.set({ status: 'draft', submittedAt: null, reviewedAt: null, reviewMessage: null })
		.where(
			and(
				eq(folioSubmissions.id, id),
				eq(folioSubmissions.userId, userId),
				inArray(folioSubmissions.status, ['pre_review', 'submitted', 'approved', 'rejected'])
			)
		)
		.returning({ id: folioSubmissions.id });
	if (!updated.length) throw new SubmissionError(m.submission_cannot_edit(), 409);
}

export async function unpublishOwnedFolio(userId: string, id: string) {
	await db.transaction(async (tx) => {
		const submission = await tx
			.update(folioSubmissions)
			.set({ status: 'draft', submittedAt: null, reviewedAt: null, reviewMessage: null })
			.where(and(eq(folioSubmissions.id, id), eq(folioSubmissions.userId, userId)))
			.returning({ id: folioSubmissions.id });
		if (!submission.length) throw new SubmissionError(m.submission_not_found(), 404);
		const updated = await tx
			.update(folios)
			.set({ isPublic: false })
			.where(and(eq(folios.id, id), eq(folios.userId, userId)))
			.returning({ id: folios.id });
		if (!updated.length) throw new SubmissionError(m.submission_folio_not_found(), 404);
	});
}

export async function deleteUserSubmission(bucket: R2Bucket, userId: string, id: string) {
	const media = await db.transaction(async (tx) => {
		const submission = await tx.query.folioSubmissions.findFirst({
			where: and(eq(folioSubmissions.id, id), eq(folioSubmissions.userId, userId)),
			columns: { imageLandscape: true, imagePortrait: true, bgm: true }
		});
		if (!submission) throw new SubmissionError(m.submission_not_found(), 404);

		const formal = await tx.query.folios.findFirst({
			where: eq(folios.id, id),
			columns: { imageLandscape: true, imagePortrait: true, bgm: true }
		});

		if (formal) await tx.delete(folios).where(eq(folios.id, id));
		const deleted = await tx
			.delete(folioSubmissions)
			.where(and(eq(folioSubmissions.id, id), eq(folioSubmissions.userId, userId)))
			.returning({ id: folioSubmissions.id });
		if (!deleted.length) throw new SubmissionError(m.submission_state_changed(), 409);

		return [
			submission.imageLandscape,
			submission.imagePortrait,
			submission.bgm,
			formal?.imageLandscape,
			formal?.imagePortrait,
			formal?.bgm
		];
	});

	await cleanupUnreferenced(bucket, [...new Set(media)]);
}

export async function getAdminPendingSubmissions() {
	const rows = await db.query.folioSubmissions.findMany({
		where: eq(folioSubmissions.status, 'submitted'),
		with: {
			user: { columns: { id: true, name: true } },
			folio: {
				columns: { isPublic: true, soulerId: true },
				with: { themes: { columns: { themeId: true } } }
			}
		},
		orderBy: [desc(folioSubmissions.updatedAt)]
	});
	return rows.map(withMediaUrls);
}

export async function rejectSubmission(id: string, reviewMessage: string) {
	const message = reviewMessage.trim();
	if (!message) throw new SubmissionError(m.submission_rejection_required());
	const updated = await db
		.update(folioSubmissions)
		.set({ status: 'rejected', reviewMessage: message, reviewedAt: new Date() })
		.where(and(eq(folioSubmissions.id, id), eq(folioSubmissions.status, 'submitted')))
		.returning({ id: folioSubmissions.id });
	if (!updated.length) throw new SubmissionError(m.submission_not_pending(), 409);
}

export async function approveSubmission(
	bucket: R2Bucket,
	id: string,
	input: {
		themeIds: string[];
		soulerId: string | null;
	}
) {
	const themeIds = [...new Set(input.themeIds.filter(Boolean))];
	const [validThemes, validSouler] = await Promise.all([
		themeIds.length
			? db.query.themes.findMany({
					where: inArray(themes.id, themeIds),
					columns: { id: true },
					with: { translations: { columns: { lang: true } } }
				})
			: [],
		input.soulerId
			? db.query.soulers.findFirst({
					where: eq(soulers.id, input.soulerId),
					columns: { id: true, checked: true },
					with: { translations: { columns: { lang: true } } }
				})
			: null
	]);
	if (validThemes.length !== themeIds.length)
		throw new SubmissionError(m.submission_invalid_themes());
	if (input.soulerId && !validSouler) throw new SubmissionError(m.submission_invalid_person());
	if (
		validThemes.some((theme) => {
			const languages = new Set(theme.translations.map((translation) => translation.lang));
			return !REQUIRED_CONTENT_LANGUAGES.every((language) => languages.has(language));
		})
	) {
		throw new SubmissionError(m.submission_theme_translations_required());
	}
	if (validSouler) {
		const languages = new Set(validSouler.translations.map((translation) => translation.lang));
		if (
			!validSouler.checked ||
			!REQUIRED_CONTENT_LANGUAGES.every((language) => languages.has(language))
		) {
			throw new SubmissionError(m.submission_person_translations_required());
		}
	}

	const previousMedia = await db.transaction(async (tx) => {
		const submission = await tx.query.folioSubmissions.findFirst({
			where: eq(folioSubmissions.id, id)
		});
		if (!submission || submission.status !== 'submitted') {
			throw new SubmissionError(m.submission_not_pending(), 409);
		}
		if (!submission.imageLandscape) throw new SubmissionError(m.submission_missing_landscape());
		if (!submission.instructions.trim())
			throw new SubmissionError(m.submission_missing_instructions());
		if (!submission.themes.length || !Object.keys(submission.translations).length) {
			throw new SubmissionError(m.submission_incomplete());
		}
		if (!submission.translations[submission.primaryLocale]) {
			throw new SubmissionError(m.submission_missing_primary());
		}

		const formalMedia =
			(await tx.query.folios.findFirst({
				where: eq(folios.id, id),
				columns: { imageLandscape: true, imagePortrait: true, bgm: true }
			})) ?? null;

		const claimed = await tx
			.update(folioSubmissions)
			.set({
				status: 'approved',
				reviewMessage: null,
				reviewedAt: new Date()
			})
			.where(and(eq(folioSubmissions.id, id), eq(folioSubmissions.status, 'submitted')))
			.returning({ id: folioSubmissions.id });
		if (!claimed.length) throw new SubmissionError(m.submission_state_changed(), 409);

		if (!formalMedia) {
			await tx
				.update(users)
				.set({ credits: sql`${users.credits} + ${FIRST_APPROVAL_REWARD_CREDITS}` })
				.where(eq(users.id, submission.userId));
		}

		await tx
			.insert(folios)
			.values({
				id,
				userId: submission.userId,
				soulerId: input.soulerId,
				primaryLocale: submission.primaryLocale,
				imageLandscape: submission.imageLandscape,
				imagePortrait: submission.imagePortrait,
				bgm: submission.bgm,
				isPublic: true
			})
			.onConflictDoUpdate({
				target: folios.id,
				set: {
					userId: submission.userId,
					soulerId: input.soulerId,
					primaryLocale: submission.primaryLocale,
					imageLandscape: submission.imageLandscape,
					imagePortrait: submission.imagePortrait,
					bgm: submission.bgm,
					isPublic: true
				}
			});

		await tx.delete(folioTranslations).where(eq(folioTranslations.folioId, id));
		await tx.insert(folioTranslations).values(
			CONTENT_LANGUAGES.flatMap((lang) => {
				const translation = submission.translations[lang];
				return translation ? [{ folioId: id, lang, ...translation }] : [];
			})
		);
		await tx.delete(folioThemes).where(eq(folioThemes.folioId, id));
		if (themeIds.length) {
			await tx
				.insert(folioThemes)
				.values(themeIds.map((themeId, sortOrder) => ({ folioId: id, themeId, sortOrder })));
		}
		await tx.delete(folioPrompts).where(eq(folioPrompts.folioId, id));
		await tx.insert(folioPrompts).values({
			folioId: id,
			instructions: submission.instructions,
			version: 1,
			isActive: true
		});
		return formalMedia;
	});

	if (previousMedia) {
		await cleanupUnreferenced(bucket, [
			previousMedia.imageLandscape,
			previousMedia.imagePortrait,
			previousMedia.bgm
		]);
	}
}
