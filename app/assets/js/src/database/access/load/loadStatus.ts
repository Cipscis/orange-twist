import type { Status } from '../../types';
import { ObjectStoreName } from '../../metadata';
import { getStatusInternal, statusCache } from '../../internal';
import { getTransactionController } from '../TransactionController';


/**
 * Loads data from a single status.
 */
export function loadStatus(id: number): Promise<Status | null> {
	// Concurrent status loading is common, so reuse ongoing requestss
	if (statusCache.has(id)) {
		return statusCache.get(id)!;
	}

	const { promise, resolve, reject } = Promise.withResolvers<Status | null>();
	statusCache.set(id, promise);

	getTransactionController().requestTransaction([ObjectStoreName.STATUS], 'readonly')
		.then((transaction) => {
			getStatusInternal(transaction, id)
				.then(resolve)
				.catch(reject)
				.finally(() => {
					// Statuses never change, so there's no reason not to continue reusing a request
					// statusCache.delete(id);
				});
		})
		.catch(reject);

	return promise;
}
