/**
 * Measure the performance of an asynchronous function.
 */
export function measureAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
	const start = performance.now();
	const promise = fn();
	promise.then(() => {
		console.timeStamp(
			name,
			start,
			undefined,
			'Profiling',
			'Orange Twist',
			'secondary',
		);
	});
	return promise;
}
