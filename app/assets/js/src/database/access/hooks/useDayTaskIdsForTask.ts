import { useMemo } from 'preact/hooks';

import {
	AsyncActionStateType,
	type AsyncActionState,
	LiveData,
	useAsyncAction,
} from 'utils/asyncAction';
import { measureAction } from 'dev/profiling';

import { loadDayTaskIdsForTask } from '../load';
import { ChangeEntityType, ChangeType } from '../types';
import { addChangeListener } from '../liveAccessManager';

/**
 * Attempts to load a list of all day task IDs for a given task. Provides an {@linkcode AsyncActionState} representing the state of that loading operation.
 */
export function useDayTaskIdsForTask(taskId: number): AsyncActionState<readonly number[]> {
	const liveDayTaskIds = useMemo(() => {
		const liveDayTaskIds = new LiveData(
			function getData(_options) {
				return loadDayTaskIdsForTask(taskId);
			},
			{
				observe(getData, signal) {
				// TODO: Limit refreshes to when the day task is for this task
					addChangeListener(
						ChangeType.ADD,
						{ type: ChangeEntityType.DAY_TASK },
						() => getData(),
						{ signal },
					);
				},
				observeState(getData, state, signal) {
					if (state.type === AsyncActionStateType.SUCCESS) {
						for (const id of state.data) {
							addChangeListener(
								`${ChangeType.CHANGE}/sortIndex`,
								{ type: ChangeEntityType.DAY_TASK, id },
								() => getData(),
								{ signal },
							);

							addChangeListener(
								ChangeType.DELETE,
								{ type: ChangeEntityType.DAY_TASK, id },
								() => getData(),
								{ signal },
							);
						}
					}
				},
			}
		);

		if (__IS_DEV__) {
			measureAction(`day task IDs for task ${taskId}`, liveDayTaskIds);
		}

		liveDayTaskIds.observe();
		return liveDayTaskIds;
	}, [taskId]);

	return useAsyncAction(liveDayTaskIds);
}
