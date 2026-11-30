/**
 * Measure the performance of an asynchronous function.
 */
export function measureAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
	if (__IS_DEV__) {
		performance.mark(`${name} start`);
	}
	const promise = fn();
	if (__IS_DEV__) {
		promise.then(() => {
			performance.mark(`${name} end`);
			performance.measure(name, `${name} start`, `${name} end`);
		});
	}
	return promise;
}
