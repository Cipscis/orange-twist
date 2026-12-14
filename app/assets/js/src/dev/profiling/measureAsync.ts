/**
 * Measure the performance of an asynchronous function.
 */
export function measureAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
	const start = performance.now();
	return fn()
		.then((result) => {
			console.timeStamp(
				name,
				start,
				undefined,
				'Profiling',
				'Orange Twist',
				'secondary',
			);
			return result;
		});
}
