import { queueMacrotask } from 'utils/queueMacrotask';

/**
 * Returns a {@linkcode Promise} that resolves when the browser has painted the next frame.
 *
 * Works by requesting an animation frame callback, which runs just before painting, and then queuing a prioritised task with {@linkcode queueMacrotask}.
 */
export function nextPaint(): Promise<void> {
	const { promise, resolve } = Promise.withResolvers<void>();

	requestAnimationFrame(() => {
		queueMacrotask(resolve);
	});

	return promise;
}
