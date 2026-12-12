import { getIdbRequestPromise } from 'utils/indexedDB';
import type { ImmutableKeys } from 'utils/ImmutableKeys';

import type { DatabaseData } from '../../types';

export interface DBCacheOptions<T extends keyof DatabaseData> {
	objectStore: T;
}

type ImmutableDatabaseEntity<T extends keyof DatabaseData> = Pick<
	DatabaseData[T][number], ImmutableKeys<DatabaseData[T][number]>
>;

/**
 * Constructs a cache of the immutable parts of a database entity, allowing for requests for one or more item of this type to make use of cached results.
 *
 * This is useful for immutable data that needs to be requested several times, for example date information for `Day` entities or a day task's day.
 */
export class DBCache<T extends keyof DatabaseData> {
	#objectStore: keyof DatabaseData;

	#results: Map<number, ImmutableDatabaseEntity<T>>;
	#requests: Map<number, IDBRequest<ImmutableDatabaseEntity<T>>>;
	#lastRequest: IDBRequest<ImmutableDatabaseEntity<T>> | null;

	constructor(options: DBCacheOptions<T>) {
		this.#objectStore = options.objectStore;

		this.#results = new Map();
		this.#requests = new Map();
		this.#lastRequest = null;
	}

	/**
	 * Retrieve one or more entities based on specified IDs, using a given transaction with appropriate access if no cached result can be used.
	 *
	 * This method will reuse prior results if possible. If other ongoing requests exist, these will also be reused. If neither of these exist, only then will a new request be placed.
	 */
	async get(ids: readonly number[], transaction: IDBTransaction): Promise<ImmutableDatabaseEntity<T>[]> {
		const resultRequests = ids.map((id) => {
			if (this.#results.has(id)) {
				return this.#results.get(id)!;
			} else if (this.#requests.has(id)) {
				return [id, this.#requests.get(id)!] as const;
			} else {
				const objectStore = transaction.objectStore(this.#objectStore);
				const request = objectStore.get(id) as IDBRequest<ImmutableDatabaseEntity<T>>;
				this.#requests.set(id, request);
				this.#lastRequest = request;
				return [id, request] as const;
			}
		});

		if (this.#lastRequest) {
			await getIdbRequestPromise(this.#lastRequest);
		}

		const results = resultRequests.map((request) => {
			if ('0' in request) {
				const [id, { result }] = request;
				this.#requests.delete(id);
				this.#results.set(id, result);
				return result;
			}

			return request;
		});

		return results;
	}
}
