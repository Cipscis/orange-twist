import type { DefaultsFor } from 'utils/DefaultsFor';
import { nextFrame } from 'utils/nextFrame';

import type { AsyncAction } from './AsyncAction';

export interface IterateWithProgressOptions {
	targetFrameRate?: number;
	maxUpdates?: number;
}

const defaults = {
	targetFrameRate: 60,
	maxUpdates: 100,
} as const satisfies DefaultsFor<IterateWithProgressOptions>;

/**
 * Perform a synchronous iteration over an array with regular progress reporting, for use with {@linkcode AsyncAction}'s progress reporting feature.
 */
export async function iterateWithProgress<T extends readonly unknown[]>(
	arr: T,
	loop: (entry: T[number], index: number) => void,
	reportProgress?: (value: number) => void,
	options?: IterateWithProgressOptions,
): Promise<void> {
	const {
		targetFrameRate,
		maxUpdates,
	} = {
		...defaults,
		...options,
	};

	let progress = 0;

	let lastFrameUpdate = performance.now();
	const targetDt = 1_000 / targetFrameRate;

	let lastIterationUpdate = 0;
	const minIterationsToUpdate = arr.length / maxUpdates;

	if (reportProgress) {
		reportProgress(0);
		await nextFrame();
	}

	for (const [index, value] of arr.entries()) {
		if (reportProgress) {
			const now = performance.now();
			const dt = now - lastFrameUpdate;
			const dIteration = index - lastIterationUpdate;

			// Only report progress if it's been long enough for the next frame, and enough iterations have passed that we're not stopping to report progress too often
			if (
				dt > targetDt &&
				dIteration > minIterationsToUpdate
			) {
				progress = index / arr.length;
				reportProgress(progress);
				await nextFrame();

				lastFrameUpdate = performance.now();
				lastIterationUpdate = index;
			}
		}

		loop(value, index);
	}

	if (reportProgress) {
		reportProgress(1);
		await nextFrame();
	}
}
