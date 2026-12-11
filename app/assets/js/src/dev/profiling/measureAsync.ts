/**
 * Measure the performance of an asynchronous function.
 */
export function measureAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
	if (!__IS_DEV__) {
		return fn();
	}

	const start = performance.now();
	const promise = fn();
	promise.then(() => {
		console.timeStamp(name, start);
	});
	return promise;
}
