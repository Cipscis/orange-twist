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

	autoClear?: {
		successMessage: string;
		failureMessage: string;
	};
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
		autoClear,

		...otherOptions
	} = options;

	const id = options.id ?? crypto.randomUUID();

	alert(<>
		<span>{message}</span>
		<ActionProgress
			action={action}
			{...otherOptions}
		/>
	</>, {
		...otherOptions,
		id,
		duration: null,
	});

	if (autoClear) {
		action.finished
			.then(() => {
				alert(autoClear.successMessage, { id });
			}).catch(() => {
				alert(autoClear.failureMessage, {
					id,
					duration: null,
					dismissible: true,
				});
			});
	}
}
