import { h, type JSX } from 'preact';

import { AsyncActionStateType, combineAsyncActionStates } from 'utils/asyncAction';

import type { useSettableStatusForTask, useSettableTask } from 'database';

import {
	IconButtonLoader,
	InlineNoteLoader,
	Notice,
	NoticeVariant,
} from 'components/shared';
import { TaskSync } from './TaskSync';

export interface TaskLoaderProps {
	taskDataState: ReturnType<typeof useSettableTask>;
	taskStatusDataState: ReturnType<typeof useSettableStatusForTask>;

}

/**
 * Handles the loading, error, and success states for asynchronously retrieving task information. If task information is loaded, uses it to render that task.
 */
export function TaskLoader(props: TaskLoaderProps): JSX.Element {
	const {
		taskDataState,
		taskStatusDataState,
	} = props;

	const combinedState = combineAsyncActionStates(
		taskDataState.getterState,
		taskStatusDataState.getterState,
	);

	if (combinedState.type === AsyncActionStateType.INITIAL) {
		return <div class="task" aria-busy>
			<IconButtonLoader />
			<IconButtonLoader />
			<InlineNoteLoader />
		</div>;
	}

	if (combinedState.type === AsyncActionStateType.ERROR) {
		return <div class="task" aria-busy>
			<IconButtonLoader />
			<IconButtonLoader />
			<div class="inline-note task__name">
				<div class="content inline-note__display">
					<Notice
						variant={NoticeVariant.ERROR}
						message={combinedState.error.message}
					/>
				</div>
			</div>
		</div>;
	}

	return <TaskSync
		task={combinedState.data[0]}
		setTask={taskDataState.setData}
		status={combinedState.data[1]}
		setStatus={taskStatusDataState.setData}
	/>;
}
