import { beforeEach, describe, expect, it, vi } from 'vitest';
import { and, eq, or, type SQL } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { PgDialect } from 'drizzle-orm/pg-core';
import * as schema from '$lib/server/db/schema';
import { users } from '$lib/server/auth/schema';
import { folios } from '../schema';
import { getAdminFolios, getFolioDetail } from '../service';
import {
	approveSubmission,
	getAdminPendingSubmissions,
	rejectSubmission,
	saveSubmissionDraft,
	startEditing,
	submitForReview,
	unpublishOwnedFolio
} from './service';
import { folioSubmissions } from './schema';

const mocks = vi.hoisted(() => ({
	update: vi.fn(),
	set: vi.fn(),
	where: vi.fn(),
	returning: vi.fn(),
	findFirst: vi.fn(),
	findFolios: vi.fn(),
	findSubmission: vi.fn(),
	findSubmissions: vi.fn(),
	select: vi.fn(),
	transaction: vi.fn(),
	insert: vi.fn(),
	values: vi.fn(),
	onConflictDoUpdate: vi.fn(),
	delete: vi.fn(),
	txSelect: vi.fn(),
	from: vi.fn(),
	forUpdate: vi.fn(),
	limit: vi.fn()
}));

vi.mock('$lib/server/db', () => ({
	db: {
		select: mocks.select,
		update: mocks.update,
		transaction: mocks.transaction,
		query: {
			folios: { findFirst: mocks.findFirst, findMany: mocks.findFolios },
			folioSubmissions: {
				findFirst: mocks.findSubmission,
				findMany: mocks.findSubmissions
			}
		}
	}
}));

const dialect = new PgDialect();
const queryDb = drizzle.mock({ schema });

beforeEach(() => {
	vi.resetAllMocks();
	mocks.update.mockReturnValue({ set: mocks.set });
	mocks.set.mockReturnValue({ where: mocks.where });
	mocks.where.mockReturnValue({ returning: mocks.returning });
	mocks.returning.mockResolvedValue([{ id: 'folio' }]);
	mocks.findFirst.mockResolvedValue(null);
	mocks.findFolios.mockResolvedValue([]);
	mocks.findSubmissions.mockResolvedValue([]);
	mocks.select.mockImplementation(queryDb.select.bind(queryDb));
	mocks.insert.mockReturnValue({ values: mocks.values });
	mocks.values.mockReturnValue({ onConflictDoUpdate: mocks.onConflictDoUpdate });
	mocks.delete.mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });
	mocks.txSelect.mockReturnValue({ from: mocks.from });
	mocks.from.mockReturnValue({ where: mocks.where });
	mocks.where.mockReturnValue({ returning: mocks.returning, for: mocks.forUpdate });
	mocks.forUpdate.mockReturnValue({ limit: mocks.limit });
	mocks.limit.mockImplementation(async () => {
		const submission = await mocks.findSubmission();
		return submission ? [submission] : [];
	});
	mocks.transaction.mockImplementation(async (run) =>
		run({
			select: mocks.txSelect,
			update: mocks.update,
			insert: mocks.insert,
			delete: mocks.delete,
			query: {
				folios: { findFirst: mocks.findFirst },
				folioSubmissions: { findFirst: mocks.findSubmission }
			}
		})
	);
});

describe('formal Folio publication', () => {
	const readyDraft = {
		id: 'folio',
		userId: 'owner',
		status: 'draft',
		reviewRevision: 2,
		primaryLocale: 'en',
		translations: {
			en: { title: 'Title', subtitle: 'Subtitle', introduction: 'Introduction' }
		},
		themes: ['Art'],
		instructions: 'Guide',
		imageLandscape: 'folios/folio/image.jpg'
	};

	it('loads formal admin entries directly from the Folio table', async () => {
		await getAdminFolios();
		const options = mocks.findFolios.mock.calls[0][0];
		const query = queryDb.query.folios.findMany(options).toSQL();

		expect(query.sql).toContain('from "folios" "folios"');
		expect(query.sql).not.toContain('folio_submissions');
	});

	it('only loads submissions awaiting review for the admin queue', async () => {
		await getAdminPendingSubmissions();
		const options = mocks.findSubmissions.mock.calls[0][0];
		const query = queryDb.query.folioSubmissions.findMany(options).toSQL();

		expect(query.sql).toMatch(/"folioSubmissions"\."status" = \$\d+/);
		expect(query.params.at(-1)).toBe('submitted');
	});

	it.each(['', '  \n\t '])('requires a non-blank rejection reason: %j', async (message) => {
		await expect(rejectSubmission('folio', message)).rejects.toMatchObject({ status: 400 });
		expect(mocks.update).not.toHaveBeenCalled();
	});

	it('stores the trimmed rejection reason', async () => {
		await rejectSubmission('folio', '  Please revise the introduction.  ');
		expect(mocks.set).toHaveBeenCalledWith(
			expect.objectContaining({
				status: 'rejected',
				reviewMessage: 'Please revise the introduction.'
			})
		);
	});

	it('queues a first submission with an incremented revision', async () => {
		mocks.findSubmission.mockResolvedValue(readyDraft);
		const queue = { send: vi.fn().mockResolvedValue(undefined) };

		await expect(submitForReview(queue, 'owner', 'folio')).resolves.toEqual({
			status: 'pre_review',
			reviewRevision: 3
		});
		expect(mocks.set).toHaveBeenCalledWith(
			expect.objectContaining({ status: 'pre_review', reviewRevision: 3 })
		);
		expect(queue.send).toHaveBeenCalledWith({ submissionId: 'folio', reviewRevision: 3 });
	});

	it('sends an existing formal Folio directly to human review', async () => {
		mocks.findSubmission.mockResolvedValue(readyDraft);
		mocks.findFirst.mockResolvedValue({ id: 'folio' });
		const queue = { send: vi.fn() };

		await expect(submitForReview(queue, 'owner', 'folio')).resolves.toEqual({
			status: 'submitted',
			reviewRevision: 3
		});
		expect(queue.send).not.toHaveBeenCalled();
	});

	it('returns the current pre-review to draft when enqueueing fails', async () => {
		mocks.findSubmission.mockResolvedValue(readyDraft);
		const queue = { send: vi.fn().mockRejectedValue(new Error('queue unavailable')) };

		await expect(submitForReview(queue, 'owner', 'folio')).rejects.toMatchObject({ status: 503 });
		expect(mocks.set).toHaveBeenLastCalledWith({ status: 'draft', submittedAt: null });
	});

	it('does not overwrite a state change when enqueueing fails', async () => {
		mocks.findSubmission.mockResolvedValue(readyDraft);
		mocks.returning.mockResolvedValueOnce([{ id: 'folio' }]).mockResolvedValueOnce([]);
		const queue = { send: vi.fn().mockRejectedValue(new Error('queue unavailable')) };

		await expect(submitForReview(queue, 'owner', 'folio')).rejects.toMatchObject({ status: 409 });
	});

	it.each(['pre_review', 'submitted', 'approved', 'rejected'])(
		'requires explicit editing before saving or submitting %s',
		async (status) => {
			mocks.findSubmission.mockResolvedValue({ status });
			await expect(
				saveSubmissionDraft(
					{} as R2Bucket,
					'owner',
					'folio',
					{
						primaryLocale: 'en',
						instructions: '',
						relatedPerson: '',
						themes: [],
						translations: [],
						removeImagePortrait: false,
						removeBgm: false
					},
					{ imageLandscape: null, imagePortrait: null, bgm: null }
				)
			).rejects.toMatchObject({ status: 409 });
			await expect(submitForReview({} as Queue, 'owner', 'folio')).rejects.toMatchObject({
				status: 409
			});
			expect(mocks.update).not.toHaveBeenCalled();
		}
	);

	it('does not touch formal content when the submission is not owned', async () => {
		mocks.returning.mockResolvedValueOnce([]);
		await expect(unpublishOwnedFolio('other', 'folio')).rejects.toMatchObject({ status: 404 });
		expect(mocks.update).toHaveBeenCalledExactlyOnceWith(folioSubmissions);
	});
	it('unpublishes and withdraws the submission together, regardless of its status', async () => {
		await unpublishOwnedFolio('owner', 'folio');
		expect(mocks.transaction).toHaveBeenCalledOnce();
		expect(mocks.update).toHaveBeenNthCalledWith(1, folioSubmissions);
		expect(mocks.update).toHaveBeenNthCalledWith(2, folios);
		expect(mocks.set).toHaveBeenNthCalledWith(1, {
			status: 'draft',
			submittedAt: null,
			reviewedAt: null,
			reviewMessage: null
		});
		expect(mocks.set).toHaveBeenNthCalledWith(2, { isPublic: false });
		for (const [where] of mocks.where.mock.calls) {
			expect(dialect.sqlToQuery(where as SQL).params).toEqual(['folio', 'owner']);
		}
	});

	it('editing changes only the submission and preserves the public version', async () => {
		await startEditing('owner', 'folio');
		expect(mocks.update).toHaveBeenCalledExactlyOnceWith(folioSubmissions);
		expect(mocks.set).toHaveBeenCalledWith({
			status: 'draft',
			submittedAt: null,
			reviewedAt: null,
			reviewMessage: null
		});
		expect(dialect.sqlToQuery(mocks.where.mock.calls[0][0]).params).toEqual([
			'folio',
			'owner',
			'pre_review',
			'submitted',
			'approved',
			'rejected'
		]);
	});

	it('approval always publishes both new and existing formal versions', async () => {
		mocks.findSubmission.mockResolvedValue({
			status: 'submitted',
			userId: 'owner',
			primaryLocale: 'en',
			instructions: 'Guide',
			themes: ['Art'],
			imageLandscape: 'cover',
			imagePortrait: null,
			bgm: null,
			translations: { en: { title: 'Title', subtitle: 'Subtitle', introduction: 'Introduction' } }
		});
		await approveSubmission({} as R2Bucket, 'folio', {
			themeIds: [],
			soulerId: null
		});
		expect(mocks.set).toHaveBeenCalledWith(
			expect.objectContaining({ status: 'approved', reviewMessage: null })
		);
		expect(mocks.values).toHaveBeenCalledWith(
			expect.objectContaining({ id: 'folio', isPublic: true })
		);
		expect(mocks.onConflictDoUpdate).toHaveBeenCalledWith(
			expect.objectContaining({ set: expect.objectContaining({ isPublic: true }) })
		);
	});

	it('rewards the author 100 credits on the first approval', async () => {
		mocks.findSubmission.mockResolvedValue({
			status: 'submitted',
			userId: 'owner',
			primaryLocale: 'en',
			instructions: 'Guide',
			themes: ['Art'],
			imageLandscape: 'cover',
			imagePortrait: null,
			bgm: null,
			translations: { en: { title: 'Title', subtitle: 'Subtitle', introduction: 'Introduction' } }
		});

		await approveSubmission({} as R2Bucket, 'folio', { themeIds: [], soulerId: null });

		expect(mocks.update).toHaveBeenCalledWith(users);
		const reward = mocks.set.mock.calls.find(([values]) => 'credits' in values)?.[0].credits;
		expect(dialect.sqlToQuery(reward).sql).toContain('"users"."credits" + $1');
		expect(dialect.sqlToQuery(reward).params).toEqual([100]);
	});

	it('does not reward the author when approving a later revision', async () => {
		mocks.findSubmission.mockResolvedValue({
			status: 'submitted',
			userId: 'owner',
			primaryLocale: 'en',
			instructions: 'Guide',
			themes: ['Art'],
			imageLandscape: 'new-cover',
			imagePortrait: null,
			bgm: null,
			translations: { en: { title: 'Title', subtitle: 'Subtitle', introduction: 'Introduction' } }
		});
		mocks.findFirst.mockResolvedValue({
			imageLandscape: 'old-cover',
			imagePortrait: null,
			bgm: null
		});

		await approveSubmission({} as R2Bucket, 'folio', { themeIds: [], soulerId: null });

		expect(mocks.update).not.toHaveBeenCalledWith(users);
	});

	it('rejects a missing or non-owned formal Folio', async () => {
		mocks.returning.mockResolvedValueOnce([{ id: 'folio' }]).mockResolvedValueOnce([]);
		await expect(unpublishOwnedFolio('other', 'folio')).rejects.toMatchObject({
			status: 404
		});
	});
});

describe('formal Folio detail visibility', () => {
	it.each([
		{ admin: false, viewer: undefined, params: ['folio', true] },
		{ admin: false, viewer: 'owner', params: ['folio', true, 'owner'] },
		{ admin: true, viewer: 'admin', params: ['folio'] }
	])('scopes detail access for $viewer (admin: $admin)', async ({ admin, viewer, params }) => {
		await getFolioDetail('folio', 'en', admin, viewer);
		const { where } = mocks.findFirst.mock.calls[0][0];
		const query = dialect.sqlToQuery(where(folios, { and, eq, or }));
		expect(query.params).toEqual(params);
		if (!admin && viewer) {
			expect(query.sql).toContain(' or ');
			expect(query.sql).toContain('"folios"."user_id"');
		}
	});
});
