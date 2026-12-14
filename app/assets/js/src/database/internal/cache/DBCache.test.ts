import {
	beforeEach,
	describe,
	expect,
	test,
} from '@jest/globals';

import { getIdbRequestPromise } from 'utils/indexedDB';

import { insertTestData } from '../../test-utils';
import { getDatabase } from '../../utils';
import { ObjectStoreName } from '../../metadata';

import { DBCache } from './DBCache';

describe('DBCache', () => {
	let transaction: IDBTransaction;
	let dayCache: DBCache<typeof ObjectStoreName.DAY>;

	beforeEach(async () => {
		await insertTestData();
		const db = await getDatabase();
		transaction = db.transaction([ObjectStoreName.DAY], 'readonly');
		dayCache = new DBCache({ objectStore: ObjectStoreName.DAY });
	});

	describe('get', () => {
		test('writes to the cache', async () => {
			const dayRequests = dayCache.get([1], transaction);
			await getIdbRequestPromise(dayRequests[0]);
			const day = dayRequests[0].result;

			const [cachedDay] = await dayCache.getCached([1], transaction);
			// It's the very same object
			expect(cachedDay).toBe(day);
		});

		test('doesn\'t read from the cache', async () => {
			const dayRequests1 = dayCache.get([1], transaction);
			await getIdbRequestPromise(dayRequests1[0]);
			const day1 = dayRequests1[0].result;

			const dayRequests2 = dayCache.get([1], transaction);
			await getIdbRequestPromise(dayRequests2[0]);
			const day2 = dayRequests2[0].result;

			expect(day1).toEqual(day2);
			expect(day1).not.toBe(day2);
		});
	});

	describe('getCached', () => {
		test('reads from the cache', async () => {
			const dayRequests = dayCache.get([1], transaction);
			await getIdbRequestPromise(dayRequests[0]);
			const day = dayRequests[0].result;

			const [cachedDay] = await dayCache.getCached([1], transaction);
			// It's the very same object
			expect(cachedDay).toBe(day);
		});

		test('writes to the cache', async () => {
			const day = (await dayCache.getCached([1], transaction))[0];
			const cachedDay = (await dayCache.getCached([1], transaction))[0];
			expect(day).toBe(cachedDay);
		});

		test('works with an empty cache', async () => {
			const day = (await dayCache.getCached([1], transaction))[0];
			expect(day).toEqual({
				id: 1,
				year: 2026,
				month: 4,
				day: 26,
				note: 'Test note 1',
			});
		});

		describe('resolves when the transaction is active', () => {
			test('when taking the hot path', async () => {
				const db = await getDatabase();
				const transaction1 = db.transaction([ObjectStoreName.DAY], 'readonly');
				const requests = dayCache.get([1, 2], transaction1);
				await getIdbRequestPromise(requests.at(-1)!);
				// All requests are resolved

				const transaction2 = db.transaction([ObjectStoreName.DAY], 'readonly');
				const results = await dayCache.getCached([1, 2], transaction2);

				expect(results).toEqual([
					{
						id: 1,
						year: 2026,
						month: 4,
						day: 26,
						note: 'Test note 1',
					},
					{
						id: 2,
						year: 2026,
						month: 4,
						day: 27,
						note: 'Test note 2',
					},
				]);

				expect(() => {
					transaction2.objectStore(ObjectStoreName.DAY).get(1);
				}).not.toThrow();
			});

			test('when taking the warm path', async () => {
				const db = await getDatabase();
				const transaction1 = db.transaction([ObjectStoreName.DAY], 'readonly');
				dayCache.get([1, 2], transaction1);
				// No requests are resolved

				const transaction2 = db.transaction([ObjectStoreName.DAY], 'readonly');
				const results = await dayCache.getCached([1, 2], transaction2);

				expect(results).toEqual([
					{
						id: 1,
						year: 2026,
						month: 4,
						day: 26,
						note: 'Test note 1',
					},
					{
						id: 2,
						year: 2026,
						month: 4,
						day: 27,
						note: 'Test note 2',
					},
				]);

				expect(() => {
					transaction2.objectStore(ObjectStoreName.DAY).get(1);
				}).not.toThrow();
			});

			test('when taking the cold path', async () => {
				const db = await getDatabase();
				const transaction1 = db.transaction([ObjectStoreName.DAY], 'readonly');
				dayCache.get([3], transaction1);
				// No requests are cached

				const transaction2 = db.transaction([ObjectStoreName.DAY], 'readonly');
				const results = await dayCache.getCached([1, 2], transaction2);

				expect(results).toEqual([
					{
						id: 1,
						year: 2026,
						month: 4,
						day: 26,
						note: 'Test note 1',
					},
					{
						id: 2,
						year: 2026,
						month: 4,
						day: 27,
						note: 'Test note 2',
					},
				]);

				expect(() => {
					transaction2.objectStore(ObjectStoreName.DAY).get(1);
				}).not.toThrow();
			});
		});
	});
});
