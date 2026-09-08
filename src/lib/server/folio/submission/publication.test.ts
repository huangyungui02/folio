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
	delete: vi.fn()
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
	mocks.transaction.mockImplementation(async (run) =>
		run({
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
	it.each(['submitted', 'approved', 'rejected'])(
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
			await expect(submitForReview('owner', 'folio')).rejects.toMatchObject({ status: 409 });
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
