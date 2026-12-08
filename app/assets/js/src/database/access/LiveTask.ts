import { AsyncActionStateType, LiveData } from 'utils/asyncAction';
import { measureAction } from 'dev/profiling';

import type { Task } from '../types';

import { ChangeEntityType, ChangeType } from './types';
import { addChangeListener } from './liveAccessManager';
import { loadTask } from './load';

/**
 * Provides live access to a task.
 */
export class LiveTask extends LiveData<Task> {
	constructor(taskId: number) {
		super(
			async function getData(_options) {
				const task = await loadTask(taskId);

				if (task === null) {
					throw new Error(`Could not find task with ID ${taskId}`);
				}

				return task;
			},
			{
				observeState(getDataArg, state, signal) {
					const changeEntity = {
						type: ChangeEntityType.TASK,
						id: taskId,
					};

					const getData = () => getDataArg();

					if (state.type === AsyncActionStateType.ERROR) {
						addChangeListener(
							ChangeType.ADD,
							changeEntity,
							getData,
							{ signal },
						);
					} else if (state.type === AsyncActionStateType.SUCCESS) {
						addChangeListener(
							ChangeType.CHANGE,
							changeEntity,
							getData,
							{ signal },
						);

						addChangeListener(
							ChangeType.DELETE,
							changeEntity,
							getData,
							{ signal },
						);
					}
				},
			},
		);

		if (__IS_DEV__) {
			measureAction(`task ${taskId}`, this);
		}
	}
}
