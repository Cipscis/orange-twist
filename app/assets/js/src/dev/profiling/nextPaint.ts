import { queueMacrotask } from 'utils/queueMacrotask';

export function nextPaint(): Promise<void> {
	const { promise, resolve } = Promise.withResolvers<void>();

	requestAnimationFrame(() => {
		queueMacrotask(resolve);
	});

	return promise;
}
