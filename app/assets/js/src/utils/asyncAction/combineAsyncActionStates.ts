import type { AsyncActionState } from './AsyncActionState';
import { AsyncActionStateType } from './AsyncActionStateType';

/**
 * Combines two {@linkcode AsyncActionState} objects into one, according to the following rules:
 *
 * - If either input state is in the initial state, the result is in the initial state
 * - Otherwise, if either input state is in the error state, the result is in the error state. The result inherits the error of stateA if it can, otherwise it inherits the error of stateB
 * - Otherwise, the result is in the success state and its data is a tuple containing the data from the input states
 * - The result is loading if either of the input states are loading
 * - The result always has `null` progress
 */
export function combineAsyncActionStates<A, B>(
	stateA: AsyncActionState<A>,
	stateB: AsyncActionState<B>
): AsyncActionState<[A, B]> {
	const loading = stateA.loading || stateB.loading;
	const progress = null;

	if (
		stateA.type === AsyncActionStateType.INITIAL ||
		stateB.type === AsyncActionStateType.INITIAL
	) {
		return {
			type: AsyncActionStateType.INITIAL,
			loading,
			progress,
		};
	}

	if (stateA.type === AsyncActionStateType.ERROR) {
		return {
			type: AsyncActionStateType.ERROR,
			error: stateA.error,
			loading,
			progress,
		};
	}

	if (stateB.type === AsyncActionStateType.ERROR) {
		return {
			type: AsyncActionStateType.ERROR,
			error: stateB.error,
			loading,
			progress,
		};
	}

	return {
		type: AsyncActionStateType.SUCCESS,
		data: [stateA.data, stateB.data],
		loading,
		progress,
	};
}
