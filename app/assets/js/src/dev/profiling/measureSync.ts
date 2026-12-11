/**
 * Measure the performance of a synchronous function.
 */
export function measureSync<T>(name: string, fn: () => T): T {
	if (!__IS_DEV__) {
		return fn();
	}

	const start = performance.now();
	const result = fn();
	console.timeStamp(name, start);
	return result;
}
