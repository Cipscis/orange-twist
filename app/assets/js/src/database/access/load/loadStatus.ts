import type { Status } from '../../types';
import { ObjectStoreName } from '../../metadata';
import { getStatusInternal } from '../../internal';
import { requestTransaction } from '../requestTransaction';

const statusRequests = new Map<number, Promise<Status | null>>();

/**
 * Loads data from a single status.
 */
export function loadStatus(id: number): Promise<Status | null> {
	// Concurrent status loading is common, so reuse ongoing requestss
	if (statusRequests.has(id)) {
		return statusRequests.get(id)!;
	}

	const { promise, resolve, reject } = Promise.withResolvers<Status | null>();
	statusRequests.set(id, promise);

	requestTransaction([ObjectStoreName.STATUS], 'readonly')
		.then((transaction) => {
			getStatusInternal(transaction, id)
				.then(resolve)
				.catch(reject)
				.finally(() => {
					// Statuses never change, so there's no reason not to continue reusing a request
					// statusRequests.delete(id);
				});
		})
		.catch(reject);

	return promise;
}
