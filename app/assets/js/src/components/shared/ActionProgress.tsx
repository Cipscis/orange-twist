import { h, type JSX } from 'preact';
import { useRef } from 'preact/hooks';

import { type AsyncAction, useAsyncAction } from 'utils/asyncAction';

export interface ActionProgressProps<T, A extends unknown[]> {
	action: AsyncAction<T, A>;
	/**
	 * If set to `true`, the progress bar will remain at its final value after the action's progress reverts to `null`.
	 *
	 * @default false
	 */
	hold?: boolean;
	defaultValue?: number;
}

/**
 * Render a progress bar that fills according to the progress of its {@linkcode ActionProgressProps["action"] action} prop.
 */
export function ActionProgress<T, A extends unknown[]>(props: ActionProgressProps<T, A>): JSX.Element | null {
	const {
		action,
		hold,
		defaultValue,
	} = props;

	const state = useAsyncAction(action);

	const progressRef = useRef(state.progress);
	if (state.progress !== null) {
		progressRef.current = state.progress;
	}

	const progress = (() => {
		if (state.progress !== null) {
			return state.progress;
		}

		if (hold && progressRef.current !== null) {
			return progressRef.current;
		}

		if (typeof defaultValue !== 'undefined') {
			return defaultValue;
		}

		return null;
	})();

	if (progress !== null) {
		return <progress
			max={1}
			value={progress}
		/>;
	}

	return null;
}
