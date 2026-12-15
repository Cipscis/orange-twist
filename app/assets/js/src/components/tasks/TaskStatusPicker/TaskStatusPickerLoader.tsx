import { h, type JSX } from 'preact';

import { AsyncActionStateType } from 'utils/asyncAction';

import type { useSettableStatusForTask } from 'database';

import {
	IconButtonLoader,
	Notice,
	NoticeVariant,
} from 'components/shared';
import { TaskStatusPickerSync } from './TaskStatusPickerSync';

export interface TaskStatusPickerLoaderProps {
	taskStatusDataState: ReturnType<typeof useSettableStatusForTask>;
	taskId: number;
}

/**
 * Handles the loading, error, and success states for asynchronously retrieving task information. If task information is loaded, uses it to render a status picker for that task.
 */
export function TaskStatusPickerLoader(props: TaskStatusPickerLoaderProps): JSX.Element {
	const {
		taskStatusDataState,
		taskId,
	} = props;

	if (taskStatusDataState.getterState.type === AsyncActionStateType.INITIAL) {
		return <IconButtonLoader />;
	}

	if (taskStatusDataState.getterState.type === AsyncActionStateType.ERROR) {
		return <Notice
			variant={NoticeVariant.ERROR}
			message={taskStatusDataState.getterState.error.message}
		/>;
	}

	return <TaskStatusPickerSync
		status={taskStatusDataState.getterState.data}
		setStatus={taskStatusDataState.setData}
		taskId={taskId}
	/>;
}
