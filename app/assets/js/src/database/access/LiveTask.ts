import { AsyncActionStateType, LiveData } from 'utils/asyncAction';
import { measureAction } from 'dev/profiling';

import type { Task } from '../types';

import { ChangeEntityType, ChangeType } from './types';
import { addChangeListener } from './liveAccessManager';
import { loadTask } from './load';
import { requestDBIdleCallback } from './requestDBIdleCallback';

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
							() => requestDBIdleCallback(getData, { signal, priority: 'low' }),
							{ signal },
						);
					}
				},
			},
		);

		measureAction(`task ${taskId}`, this);
	}
}
