import { h, type JSX } from 'preact';

import { AsyncActionStateType, type AsyncActionState } from 'utils/asyncAction';

import type { DayTask, useSettableTask } from 'database';

import {
	Loader,
	Notice,
	NoticeVariant,
} from 'components/shared';
import { TaskDetailSync } from './TaskDetailSync';

export interface TaskDetailLoaderProps {
	taskDataState: ReturnType<typeof useSettableTask>;
	dayTaskIdsDataState: AsyncActionState<readonly number[]>;
	currentDayTaskDataState: AsyncActionState<DayTask>;
}

/**
 * Handles the loading, error, and success states for asynchronously retrieving task information. If day task information is loaded, uses it to render a detailed view of that task, including its notes,.
 */
export function TaskDetailLoader(props: TaskDetailLoaderProps): JSX.Element {
	const {
		taskDataState,
		dayTaskIdsDataState,
		currentDayTaskDataState,
	} = props;

	if (
		taskDataState.getterState.type === AsyncActionStateType.INITIAL ||
		dayTaskIdsDataState.type === AsyncActionStateType.INITIAL ||
		currentDayTaskDataState.type === AsyncActionStateType.INITIAL
	) {
		return <Loader />;
	}

	if (taskDataState.getterState.type === AsyncActionStateType.ERROR) {
		return <Notice
			variant={NoticeVariant.ERROR}
			message={taskDataState.getterState.error.message}
		/>;
	} else if (dayTaskIdsDataState.type === AsyncActionStateType.ERROR) {
		return <Notice
			variant={NoticeVariant.ERROR}
			message={dayTaskIdsDataState.error.message}
		/>;
	}

	const currentDayTaskId = currentDayTaskDataState.type === AsyncActionStateType.SUCCESS
		? currentDayTaskDataState.data.id
		: undefined;

	return <TaskDetailSync
		task={taskDataState.getterState.data}
		setTask={taskDataState.setData}
		dayTaskIds={dayTaskIdsDataState.data}
		currentDayTaskId={currentDayTaskId}
	/>;
}
