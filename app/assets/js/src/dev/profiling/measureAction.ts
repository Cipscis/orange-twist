import type { AsyncAction } from 'utils/asyncAction';

/**
 * Measure the performance of an {@linkcode AsyncAction}.
 */
export function measureAction<T, A extends unknown[]>(
	name: string,
	action: Pick<AsyncAction<T, A>, 'addEventListener'>,
): void {
	if (!__IS_DEV__) {
		return;
	}

	let start: DOMHighResTimeStamp;
	action.addEventListener('loadstart', () => {
		start = performance.now();
	});
	action.addEventListener('load', () => {
		const end = performance.now();
		const duration = end - start;
		const slowThreshold = 50;
		const colour = duration >= slowThreshold ? 'secondary' : 'primary';
		console.timeStamp(
			`load ${name}`,
			start,
			end,
			'AsyncAction',
			'Orange Twist',
			colour,
		);
	});
	action.addEventListener('abort', () => {
		console.timeStamp(
			`load ${name} (abort)`,
			start,
			undefined,
			'AsyncAction',
			'Orange Twist',
			'secondary',
		);
	});
	action.addEventListener('error', () => {
		console.timeStamp(
			`load ${name} (error)`,
			start,
			undefined,
			'AsyncAction',
			'Orange Twist',
			'error',
			{
				test: 'foo',
			},
		);
	});
}
