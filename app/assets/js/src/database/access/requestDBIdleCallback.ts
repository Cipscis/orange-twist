import { queueMacrotask } from 'utils/queueMacrotask';

import { getTransactionController } from './TransactionController';

export interface RequestDBIdleCallbackOptions {
	/**
	 * An {@linkcode AbortSignal} which, if aborted, will cancel the requested callback.
	 */
	signal?: AbortSignal;
	/**
	 * A high priority callback will be called instantly if there is no ongoing database activity.
	 *
	 * A low priority callback will be delayed until the next task before being queued, in case other database activity is beginning in this task.
	 *
	 * @default 'high'
	 */
	priority?: 'high' | 'low';
}

/**
 * Defer a callback until there are no ongoing database transactions. If the database is currently idle, the callback executes immediately.
 */
export async function requestDBIdleCallback<T>(
	callback: () => T,
	options?: RequestDBIdleCallbackOptions,
): Promise<T> {
	const transactionController = getTransactionController();

	// If this is a low priority request and the database is currently idle, wait until the next task
	if (options?.priority === 'low' && transactionController.idle) {
		const { promise, resolve } = Promise.withResolvers<void>();
		queueMacrotask(() => {
			resolve();
		});
		await promise;
	}

	// If the database is idle, execute synchronously
	if (transactionController.idle) {
		const result = callback();
		return Promise.resolve(result);
	}

	// Otherwise, defer until transactionGroupComplete
	const { promise, resolve } = Promise.withResolvers<T>();
	transactionController.addEventListener(
		'transactionGroupComplete',
		() => {
			const result = callback();
			resolve(result);
		},
		{
			once: true,
			...options,
		},
	);

	return promise;
}
