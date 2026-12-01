import { h, Fragment } from 'preact';

import type { AsyncAction } from 'utils/asyncAction';

import { alert, type ToastOptions } from '../alert';
import { ActionProgress } from 'components/shared';

export interface ProgressOptions<
	T, C extends unknown[]
> extends Omit<ToastOptions, 'duration'> {
	message: string;
	action: AsyncAction<T, C>;
}

export function progress<T, C extends unknown[]>(options: ProgressOptions<T, C>): void {
	const {
		message,
		action,
		...otherOptions
	} = options;

	alert(<>
		<span>{message}</span>
		<ActionProgress action={action} />
	</>, {
		...otherOptions,
		duration: null,
	});
}
