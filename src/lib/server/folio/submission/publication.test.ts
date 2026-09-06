import { beforeEach, describe, expect, it, vi } from 'vitest';
import { and, eq, or, type SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { folios } from '../schema';
import { getFolioDetail } from '../service';
import { setOwnedFolioPublication } from './service';

const mocks = vi.hoisted(() => ({
	update: vi.fn(),
	set: vi.fn(),
	where: vi.fn(),
	returning: vi.fn(),
	findFirst: vi.fn()
}));

vi.mock('$lib/server/db', () => ({
	db: {
		update: mocks.update,
		query: { folios: { findFirst: mocks.findFirst } }
	}
}));

const dialect = new PgDialect();

beforeEach(() => {
	vi.resetAllMocks();
	mocks.update.mockReturnValue({ set: mocks.set });
	mocks.set.mockReturnValue({ where: mocks.where });
	mocks.where.mockReturnValue({ returning: mocks.returning });
	mocks.returning.mockResolvedValue([{ id: 'folio' }]);
	mocks.findFirst.mockResolvedValue(null);
});

describe('formal Folio publication', () => {
	it.each([true, false])(
		'updates publication to %s without consulting draft status',
		async (isPublic) => {
			await setOwnedFolioPublication('owner', 'folio', isPublic);
			expect(mocks.update).toHaveBeenCalledWith(folios);
			expect(mocks.set).toHaveBeenCalledExactlyOnceWith({ isPublic });
			const query = dialect.sqlToQuery(mocks.where.mock.calls[0][0] as SQL);
			expect(query.params).toEqual(['folio', 'owner']);
			expect(query.sql).toContain('"folios"."user_id"');
		}
	);

	it('rejects a missing or non-owned formal Folio', async () => {
		mocks.returning.mockResolvedValue([]);
		await expect(setOwnedFolioPublication('other', 'folio', true)).rejects.toMatchObject({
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
