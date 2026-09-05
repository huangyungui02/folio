import { and, desc, eq, inArray, or } from 'drizzle-orm';
import { z } from 'zod';
import {
	CONTENT_LANGUAGES,
	contentLanguageSchema,
	REQUIRED_CONTENT_LANGUAGES,
	type ContentLanguage
} from '$lib/content-language';
import { db } from '$lib/server/db';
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
import { folioSubmissions, type FolioSubmissionTranslations } from './schema';

export class SubmissionError extends Error {
	constructor(
		message: string,
		readonly status = 400
	) {
		super(message);
	}
}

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
	publishOnApproval: boolean;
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

function normalizeThemes(values: string[]) {
	const result: string[] = [];
	const seen = new Set<string>();
	for (const raw of values) {
		const name = raw.trim();
		if (!name) continue;
		if (Array.from(name).length > 128) throw new SubmissionError('每个主题词不能超过 128 个字符。');
		const key = name.toLocaleLowerCase();
		if (!seen.has(key)) {
			seen.add(key);
			result.push(name);
		}
	}
	if (result.length > 3) throw new SubmissionError('主题词最多填写三个。');
	return result;
}

function normalizeDraft(input: DraftInput) {
	const primaryLocale = contentLanguageSchema.safeParse(input.primaryLocale);
	if (!primaryLocale.success) throw new SubmissionError('主要语言无效。');

	const translations: FolioSubmissionTranslations = {};
	for (const value of input.translations) {
		const parsed = draftTranslationSchema.safeParse(value);
		if (!parsed.success) throw new SubmissionError('语言内容过长或格式不正确。');
		const { lang, ...translation } = parsed.data;
		if (Object.values(translation).every((field) => !field)) continue;
		translations[lang] = translation;
	}
	const normalizedThemes = normalizeThemes(input.themes);

	const instructions = instructionsSchema.or(z.literal('')).safeParse(input.instructions.trim());
	const relatedPerson = relatedPersonSchema.safeParse(input.relatedPerson);
	if (!instructions.success) {
		throw new SubmissionError('行为指令不能超过 10,000 个字符。');
	}
	if (!relatedPerson.success) throw new SubmissionError('相关人物不能超过 128 个字符。');

	return {
		primaryLocale: primaryLocale.data,
		instructions: instructions.data,
		relatedPerson: relatedPerson.data,
		publishOnApproval: input.publishOnApproval,
		removeImagePortrait: input.removeImagePortrait,
		removeBgm: input.removeBgm,
		themes: normalizedThemes,
		translations
	};
}

function assertReadyForReview(submission: {
	primaryLocale: ContentLanguage;
	translations: FolioSubmissionTranslations;
	themes: string[];
	instructions: string;
	imageLandscape: string | null | undefined;
}) {
	const primary = submission.translations[submission.primaryLocale];
	if (!primary || !primary.title || !primary.subtitle || !primary.introduction) {
		throw new SubmissionError(
			`请完整填写主要语言「${localeNames[submission.primaryLocale]}」的标题、副标题和简介。`
		);
	}
	for (const lang of CONTENT_LANGUAGES) {
		const translation = submission.translations[lang];
		if (!translation) continue;
		const fields = [translation.title, translation.subtitle, translation.introduction];
		if (fields.some(Boolean) && !fields.every(Boolean)) {
			throw new SubmissionError(`「${localeNames[lang]}」的标题、副标题和简介必须全部填写。`);
		}
	}
	if (submission.themes.length < 1 || submission.themes.length > 3) {
		throw new SubmissionError('请填写一到三个主题词。');
	}
	if (!submission.imageLandscape) throw new SubmissionError('请上传 4:3 图片后再提交。');
	if (!submission.instructions) throw new SubmissionError('请填写行为指令后再提交。');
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

export async function createSubmission(
	bucket: R2Bucket,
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
			assertReadyForReview({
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
			publishOnApproval: draft.publishOnApproval,
			imageLandscape: uploads.imageLandscape,
			imagePortrait: uploads.imagePortrait,
			bgm: uploads.bgm,
			status: submit ? 'submitted' : 'draft',
			submittedAt: submit ? new Date() : null
		});
	} catch (error) {
		await Promise.allSettled(Object.values(uploads).map((key) => deleteMedia(bucket, key)));
		throw error;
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
	files: SubmissionFiles
) {
	const draft = normalizeDraft(input);
	const existing = await db.query.folioSubmissions.findFirst({
		where: and(eq(folioSubmissions.id, id), eq(folioSubmissions.userId, userId))
	});
	if (!existing) throw new SubmissionError('未找到投稿。', 404);
	if (existing.status === 'submitted') throw new SubmissionError('审核中的投稿不能修改。', 409);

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

		await db.transaction(async (tx) => {
			const current = await tx.query.folioSubmissions.findFirst({
				where: and(eq(folioSubmissions.id, id), eq(folioSubmissions.userId, userId))
			});
			if (!current) throw new SubmissionError('未找到投稿。', 404);
			if (current.status === 'submitted') throw new SubmissionError('审核中的投稿不能修改。', 409);

			await tx
				.update(folioSubmissions)
				.set({
					primaryLocale: draft.primaryLocale,
					translations: draft.translations,
					themes: draft.themes,
					instructions: draft.instructions,
					relatedPerson: draft.relatedPerson,
					publishOnApproval: draft.publishOnApproval,
					status: 'draft',
					...(uploads.imageLandscape ? { imageLandscape: uploads.imageLandscape } : {}),
					...(uploads.imagePortrait ? { imagePortrait: uploads.imagePortrait } : {}),
					...(!uploads.imagePortrait && draft.removeImagePortrait ? { imagePortrait: null } : {}),
					...(uploads.bgm ? { bgm: uploads.bgm } : {}),
					...(!uploads.bgm && draft.removeBgm ? { bgm: null } : {})
				})
				.where(eq(folioSubmissions.id, id));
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

export async function submitForReview(userId: string, id: string) {
	return db.transaction(async (tx) => {
		const submission = await tx.query.folioSubmissions.findFirst({
			where: and(eq(folioSubmissions.id, id), eq(folioSubmissions.userId, userId))
		});
		if (!submission) throw new SubmissionError('未找到投稿。', 404);
		if (submission.status !== 'draft' && submission.status !== 'rejected') {
			throw new SubmissionError('只有草稿或被拒绝的投稿可以提交。', 409);
		}
		assertReadyForReview(submission);

		const updated = await tx
			.update(folioSubmissions)
			.set({ status: 'submitted', submittedAt: new Date() })
			.where(
				and(
					eq(folioSubmissions.id, id),
					eq(folioSubmissions.userId, userId),
					inArray(folioSubmissions.status, ['draft', 'rejected'])
				)
			)
			.returning({ id: folioSubmissions.id });
		if (!updated.length) throw new SubmissionError('投稿状态已经改变，请刷新后重试。', 409);
	});
}

export async function startEditing(userId: string, id: string) {
	const updated = await db
		.update(folioSubmissions)
		.set({ status: 'draft', submittedAt: null })
		.where(
			and(
				eq(folioSubmissions.id, id),
				eq(folioSubmissions.userId, userId),
				inArray(folioSubmissions.status, ['submitted', 'approved', 'rejected'])
			)
		)
		.returning({ id: folioSubmissions.id });
	if (!updated.length) throw new SubmissionError('当前投稿不能进入编辑状态。', 409);
}

export async function setOwnedFolioPublication(userId: string, id: string, isPublic: boolean) {
	const submission = await db.query.folioSubmissions.findFirst({
		where: and(eq(folioSubmissions.id, id), eq(folioSubmissions.userId, userId)),
		columns: { status: true }
	});
	if (submission?.status !== 'approved') {
		throw new SubmissionError('只有已通过审核的 Folio 可以更改发布状态。', 409);
	}
	const updated = await db
		.update(folios)
		.set({ isPublic })
		.where(and(eq(folios.id, id), eq(folios.userId, userId)))
		.returning({ id: folios.id });
	if (!updated.length) throw new SubmissionError('未找到可操作的正式 Folio。', 404);
}

export async function deleteUserSubmission(bucket: R2Bucket, userId: string, id: string) {
	const media = await db.transaction(async (tx) => {
		const submission = await tx.query.folioSubmissions.findFirst({
			where: and(eq(folioSubmissions.id, id), eq(folioSubmissions.userId, userId)),
			columns: { imageLandscape: true, imagePortrait: true, bgm: true }
		});
		if (!submission) throw new SubmissionError('未找到投稿。', 404);

		const formal = await tx.query.folios.findFirst({
			where: eq(folios.id, id),
			columns: { imageLandscape: true, imagePortrait: true, bgm: true }
		});

		if (formal) await tx.delete(folios).where(eq(folios.id, id));
		const deleted = await tx
			.delete(folioSubmissions)
			.where(and(eq(folioSubmissions.id, id), eq(folioSubmissions.userId, userId)))
			.returning({ id: folioSubmissions.id });
		if (!deleted.length) throw new SubmissionError('投稿状态已经改变，请刷新后重试。', 409);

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

export async function getAdminSubmissions() {
	const rows = await db.query.folioSubmissions.findMany({
		where: eq(folioSubmissions.status, 'submitted'),
		with: {
			user: { columns: { id: true, name: true, email: true } },
			folio: {
				columns: { isPublic: true, soulerId: true },
				with: { themes: { columns: { themeId: true } } }
			}
		},
		orderBy: [desc(folioSubmissions.submittedAt), desc(folioSubmissions.updatedAt)]
	});
	return rows.map(withMediaUrls);
}

export async function rejectSubmission(id: string, reviewMessage: string) {
	const message = reviewMessage.trim();
	if (!message) throw new SubmissionError('拒绝投稿时必须填写审核意见。');
	const updated = await db
		.update(folioSubmissions)
		.set({ status: 'rejected', reviewMessage: message, reviewedAt: new Date() })
		.where(and(eq(folioSubmissions.id, id), eq(folioSubmissions.status, 'submitted')))
		.returning({ id: folioSubmissions.id });
	if (!updated.length) throw new SubmissionError('投稿已不在待审核状态，请刷新后重试。', 409);
}

export async function approveSubmission(
	bucket: R2Bucket,
	id: string,
	input: {
		themeIds: string[];
		soulerId: string | null;
		reviewMessage: string;
		publishOnApproval: boolean;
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
	if (validThemes.length !== themeIds.length) throw new SubmissionError('包含无效的正式主题。');
	if (input.soulerId && !validSouler) throw new SubmissionError('所选相关人物不存在。');
	if (
		validThemes.some((theme) => {
			const languages = new Set(theme.translations.map((translation) => translation.lang));
			return !REQUIRED_CONTENT_LANGUAGES.every((language) => languages.has(language));
		})
	) {
		throw new SubmissionError('所选正式主题需要先补齐简体中文和英文内容。');
	}
	if (validSouler) {
		const languages = new Set(validSouler.translations.map((translation) => translation.lang));
		if (
			!validSouler.checked ||
			!REQUIRED_CONTENT_LANGUAGES.every((language) => languages.has(language))
		) {
			throw new SubmissionError('所选相关人物需要先确认并补齐简体中文和英文内容。');
		}
	}

	const previousMedia = await db.transaction(async (tx) => {
		const submission = await tx.query.folioSubmissions.findFirst({
			where: eq(folioSubmissions.id, id)
		});
		if (!submission || submission.status !== 'submitted') {
			throw new SubmissionError('投稿已不在待审核状态，请刷新后重试。', 409);
		}
		if (!submission.imageLandscape) throw new SubmissionError('投稿缺少 4:3 图片。');
		if (!submission.instructions.trim()) throw new SubmissionError('投稿缺少 Instructions。');
		if (!submission.themes.length || !Object.keys(submission.translations).length) {
			throw new SubmissionError('投稿内容不完整，无法通过。');
		}
		if (!submission.translations[submission.primaryLocale]) {
			throw new SubmissionError('投稿缺少主要语言内容。');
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
				publishOnApproval: input.publishOnApproval,
				reviewMessage: input.reviewMessage.trim() || null,
				reviewedAt: new Date()
			})
			.where(and(eq(folioSubmissions.id, id), eq(folioSubmissions.status, 'submitted')))
			.returning({ id: folioSubmissions.id });
		if (!claimed.length) throw new SubmissionError('投稿状态已经改变，请刷新后重试。', 409);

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
				isPublic: input.publishOnApproval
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
					isPublic: input.publishOnApproval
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
