import { h, type JSX } from 'preact';

import { type AsyncAction, useAsyncAction } from 'utils/asyncAction';

export interface ActionProgressProps<T, A extends unknown[]> {
	action: AsyncAction<T, A>;
	defaultValue?: number;
}

/**
 * Render a progress bar that fills according to the progress of its {@linkcode ActionProgressProps["action"] action} prop.
 */
export function ActionProgress<T, A extends unknown[]>(props: ActionProgressProps<T, A>): JSX.Element | null {
	const {
		action,
		defaultValue,
	} = props;

	const state = useAsyncAction(action);

	if (state.progress !== null) {
		return <progress
			max={1}
			value={state.progress}
		/>;
	}

	if (typeof defaultValue !== 'undefined') {
		return <progress
			max={1}
			value={defaultValue}
		/>;
	}

	return null;
}
