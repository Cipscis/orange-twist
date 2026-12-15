import { h, type JSX } from 'preact';

import type { Status } from 'database';
import {
	AsyncActionStateType,
	combineAsyncActionStates,
	type AsyncActionState,
} from 'utils/asyncAction';

import { IconButton, IconButtonLoader } from 'components/shared';

import {
	type StatusPickerSyncProps,
	StatusPickerSync,
} from './StatusPickerSync';

export interface StatusPickerLoaderProps extends Omit<StatusPickerSyncProps, 'status' | 'statuses'> {
	statusAsyncState: AsyncActionState<Status>;
	statusesAsyncState: AsyncActionState<readonly Status[]>;
}

/**
 * Handles the loading, error, and success states for asynchronously retrieving status information. If status information is loaded, uses it to render a status picker.
 */
export function StatusPickerLoader(props: StatusPickerLoaderProps): JSX.Element | null {
	const {
		statusAsyncState,
		statusesAsyncState,
	} = props;

	const combinedState = combineAsyncActionStates(
		statusAsyncState,
		statusesAsyncState,
	);

	if (combinedState.type === AsyncActionStateType.INITIAL) {
		return <IconButtonLoader />;
	}

	if (combinedState.type === AsyncActionStateType.ERROR) {
		return <IconButton
			icon="!"
			title={combinedState.error.message}
			style={{
				'--colour': 'var(--red)',
			}}
		/>;
	}

	return <StatusPickerSync
		{...props}
		status={combinedState.data[0]}
		statuses={combinedState.data[1]}
	/>;
}
