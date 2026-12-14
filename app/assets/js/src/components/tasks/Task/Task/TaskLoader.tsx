import { h, type JSX } from 'preact';

import { AsyncActionStateType } from 'utils/asyncAction';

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

	if (
		taskDataState.getterState.type === AsyncActionStateType.INITIAL ||
		taskStatusDataState.getterState.type === AsyncActionStateType.INITIAL
	) {
		return <div class="task" aria-busy>
			<IconButtonLoader />
			<IconButtonLoader />
			<InlineNoteLoader />
		</div>;
	}

	if (
		taskDataState.getterState.type === AsyncActionStateType.ERROR ||
		taskStatusDataState.getterState.type === AsyncActionStateType.ERROR
	) {
		const error = (() => {
			if (taskDataState.getterState.type === AsyncActionStateType.ERROR) {
				return taskDataState.getterState.error;
			}

			if (taskStatusDataState.getterState.type === AsyncActionStateType.ERROR) {
				return taskStatusDataState.getterState.error;
			}

			throw new Error('Could not find error in TaskLoader error state');
		})();

		return <div class="task" aria-busy>
			<IconButtonLoader />
			<IconButtonLoader />
			<div class="inline-note task__name">
				<div class="content inline-note__display">
					<Notice
						variant={NoticeVariant.ERROR}
						message={error.message}
					/>
				</div>
			</div>
		</div>;
	}

	return <TaskSync
		task={taskDataState.getterState.data}
		setTask={taskDataState.setData}
		status={taskStatusDataState.getterState.data}
		setStatus={taskStatusDataState.setData}
	/>;
}
