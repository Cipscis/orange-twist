import { h, Fragment } from 'preact';

import type { AsyncAction } from 'utils/asyncAction';

import { alert, type ToastOptions } from '../alert';
import { ActionProgress } from 'components/shared';
import type { ActionProgressProps } from 'components/shared/ActionProgress';

export interface ProgressOptions<
	T, A extends unknown[]
> extends Omit<ToastOptions, 'duration'>, ActionProgressProps<T, A> {
	message: string;
	action: AsyncAction<T, A>;
}

/**
 * Display a live progress indicator for an {@linkcode AsyncAction} in the UI.
 */
export function progress<
	T, A extends unknown[]
>(options: ProgressOptions<T, A>): void {
	const {
		message,
		action,
		...otherOptions
	} = options;

	alert(<>
		<span>{message}</span>
		<ActionProgress
			action={action}
			{...otherOptions}
		/>
	</>, {
		...otherOptions,
		duration: null,
	});
}
