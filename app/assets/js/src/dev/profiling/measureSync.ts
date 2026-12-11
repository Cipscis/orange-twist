/**
 * Measure the performance of a synchronous function.
 */
export function measureSync<T>(name: string, fn: () => T): T {
	const start = performance.now();
	const result = fn();
	console.timeStamp(name, start);
	return result;
}
