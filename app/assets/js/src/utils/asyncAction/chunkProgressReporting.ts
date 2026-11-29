import type { AsyncAction } from './AsyncAction';

/**
 * Construct functions for reporting progress of individual sections of an asynchronous action. This is intended to be used with {@linkcode AsyncAction}'s progress reporting functionality, if an action has multiple steps that need their progress reported in different ways.
 *
 * If `reportProgress` is undefined, returns an empty array.
 *
 * @example
 * ```ts
 * const [
 *     reportStepAProgress,
 *     reportStepBProgress,
 * ] = chunkProgressReporting(
 *     reportProgress,
 *     [0.3, 0.7],
 * );
 * ```
 */
export function chunkProgressReporting(
	reportProgress: ((progress: number) => void) | undefined,
	segments: readonly number[],
): readonly ((progress: number) => void)[] {
	if (!reportProgress) {
		return [];
	}

	let base = 0;
	const sum = segments.reduce((a, b) => a + b, 0);

	const reportProgressSegmentArr: ((progress: number) => void)[] = [];

	for (const segment of segments) {
		const segmentBase = base;
		const scale = segment / sum;
		reportProgressSegmentArr.push((progress) => {
			reportProgress(segmentBase + progress * scale);
		});

		base += segment;
	}

	return reportProgressSegmentArr;
}
