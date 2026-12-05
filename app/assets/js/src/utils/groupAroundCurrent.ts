import type { DefaultsFor } from './DefaultsFor';

export interface GroupAroundCurrentOptions {
	/**
	 * The maximum number of items before and after the current item to display.
	 *
	 * So, for example, 3 displays up to 7 items total in the current window: 3 behind, the current item, 3 after.
	 */
	windowSize?: number;
}

const defaults = {
	windowSize: 3,
} as const satisfies DefaultsFor<GroupAroundCurrentOptions>;

/**
 * Splits an array into three parts, with a small window around a specified current index.
 *
 * This is useful for splitting long lists where only a small consecutive portion is useful up so only the useful part can be initially loaded and displayed.
 */
export function groupAroundCurrent<T>(
	arr: readonly T[],
	currentIndex: number,
	options?: GroupAroundCurrentOptions,
): [previous: T[], current: T[], next: T[]] {
	const {
		windowSize,
	} = {
		...defaults,
		...options,
	};

	const windowStart = Math.max(0, currentIndex - windowSize);
	const windowEnd = currentIndex + windowSize + 1;

	const previousWindow = arr.slice(0, windowStart);
	const currentWindow = arr.slice(windowStart, windowEnd);
	const futureWindow = arr.slice(windowEnd);

	return [
		previousWindow,
		currentWindow,
		futureWindow,
	];
}
