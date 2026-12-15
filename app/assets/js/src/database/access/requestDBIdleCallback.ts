import { getTransactionController } from './TransactionController';

export interface RequestDBIdleCallbackOptions {
	signal?: AbortSignal;
}

/**
 * Defer a callback until there are no ongoing database transactions. If the database is currently idle, the callback executes immediately.
 */
export function requestDBIdleCallback<T>(
	callback: () => T,
	options?: RequestDBIdleCallbackOptions,
): Promise<T> {
	const transactionController = getTransactionController();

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
