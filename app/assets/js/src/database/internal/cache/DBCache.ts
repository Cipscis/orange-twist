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
				return this.#results.get(id)!;
			} else if (this.#requests.has(id)) {
				return [id, this.#requests.get(id)!] as const;
			} else {
				const request = (this.get([id], transaction
					// This type assertion is safe because it is strictly narrowing, TypeScript just can't see that
				) as IDBRequest<
					| ImmutableDatabaseEntity<T>
					| undefined
				>[])[0];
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
				if (typeof result !== 'undefined') {
					this.#results.set(id, result);
				}
				return result;
			}

			return request;
		});

		return results;
	}

	/**
	 * Retrieve one or more entities based on specified IDs, using a given transaction with appropriate access if no cached result can be used.
	 *
	 * This method always place prior requests, and will reuse their results or even ongoing requests in later requests using {@linkcode DBCache.getCached}.
	 */
	get(
		ids: Iterable<number>,
		transaction: IDBTransaction
	): IDBRequest<
		| DatabaseData[T][number]
		| undefined
	>[] {
		const objectStore = transaction.objectStore(this.#objectStore);

		// Collect all requests, cache and that don't already have known results, and keep track of the last request made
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
					// This type assertion is safe because it is strictly narrowing, TypeScript just can't see that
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
			// This type assertion is safe because it is strictly narrowing, TypeScript just can't see that
			this.#lastRequest = request as IDBRequest<
				| ImmutableDatabaseEntity<T>
				| undefined
			>;
			requests.push(request);
		}

		return requests;
	}
}
