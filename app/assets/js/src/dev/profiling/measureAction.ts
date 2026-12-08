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

	const id = Math.random().toString(16).substring(2, 10);

	action.addEventListener('loadstart', () => {
		performance.mark(`load ${name} start ${id}`);
	});
	action.addEventListener('loadend', () => {
		performance.mark(`load ${name} end ${id}`);
		performance.measure(`load ${name}`, `load ${name} start ${id}`, `load ${name} end ${id}`);
	});
}
