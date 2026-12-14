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
 * This is useful for immutable data that needs to be requested several times, for example date information for `Day` entities, or a day task's day.
 */
export class DBCache<T extends keyof DatabaseData> {
	#objectStore: keyof DatabaseData;

	#results: Map<number, ImmutableDatabaseEntity<T>>;
	#requests: Map<number, IDBRequest<
		| ImmutableDatabaseEntity<T>
		| undefined
	>>;
	#lastRequest: IDBRequest<
		| ImmutableDatabaseEntity<T>
		| undefined
	> | null;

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
	async getCached(ids: Iterable<number>, transaction: IDBTransaction): Promise<(
		| ImmutableDatabaseEntity<T>
		| undefined
	)[]> {
		const resultRequests = Array.from(ids).map((id) => {
			if (this.#results.has(id)) {
				// Hot path: read result directly from cache
				// This non-null assertion is safe because we just checked the map has this entry
				return this.#results.get(id)!;
			} else if (this.#requests.has(id)) {
				// Warm path: reuse ongoing request from cache
				// This non-null assertion is safe because we just checked the map has this entry
				return [id, this.#requests.get(id)!] as const;
			} else {
				// Cold path: make a fresh request
				const request = (this.get([id], transaction
					// This type assertion is safe because it is strictly narrowing
				) as IDBRequest<
					| ImmutableDatabaseEntity<T>
					| undefined
				>[])[0];
				return [id, request] as const;
			}
		});

		// If we used any in-flight requests, from either the warm or cold paths, we must wait for them to resolve before reading the results
		if (this.#lastRequest) {
			await getIdbRequestPromise(this.#lastRequest);
		}

		const results = resultRequests.map((request) => {
			// If the hot path could be used, we stored the result directly
			if (!('0' in request)) {
				return request;
			}

			// If the hot path couldn't be used, we stored a tuple of the ID and the IDBRequest
			const [id, { result }] = request;
			this.#requests.delete(id);
			if (typeof result !== 'undefined') {
				this.#results.set(id, result);
			}
			return result;
		});

		return results;
	}

	/**
	 * Retrieve one or more entities based on specified IDs, using a given transaction with appropriate access.
	 *
	 * This method makes new requests and caches them, allowing {@linkcode DBCache.getCached} to reuse their results or even ongoing requests.
	 *
	 * Because it provides fresh results each time, mutable parts of the database entry are still available.
	 */
	get(
		ids: Iterable<number>,
		transaction: IDBTransaction
	): IDBRequest<
		| DatabaseData[T][number]
		| undefined
	>[] {
		const objectStore = transaction.objectStore(this.#objectStore);

		// Collect all requests, cache any that don't already have known results, and keep track of the last request made
		const requests: IDBRequest<
			| DatabaseData[T][number]
			| undefined
		>[] = [];
		for (const id of ids) {
			// This type assertion is safe because of other controls over what gets put into the database
			const request = objectStore.get(id) as IDBRequest<
				| DatabaseData[T][number]
				| undefined
			>;
			if (!this.#results.has(id)) {
				this.#requests.set(
					id,
					// This type assertion is safe because it is strictly narrowing
					request as IDBRequest<
						| ImmutableDatabaseEntity<T>
						| undefined
					>,
				);
				// Upgrade the cache from a request to a result when it succeeds
				request.addEventListener('success', () => {
					this.#requests.delete(id);
					this.#results.set(id, request.result!);
				});
			}
			// This type assertion is safe because it is strictly narrowing
			this.#lastRequest = request as IDBRequest<
				| ImmutableDatabaseEntity<T>
				| undefined
			>;
			requests.push(request);
		}

		return requests;
	}
}
