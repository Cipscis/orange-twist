import { AsyncActionStateType, LiveData } from 'utils/asyncAction';
import { measureAction } from 'dev/profiling';

import type { Status, Task } from '../types';

import { ChangeEntityType, ChangeType } from './types';
import { addChangeListener } from './liveAccessManager';

import {
	loadTask,
	loadStatusForTask,
	loadStatus,
} from './load';
import { requestDBIdleCallback } from './requestDBIdleCallback';

/**
 * Provides live access to a task and its status, derived from its canonical day task.
 */
export class LiveTaskWithStatus extends LiveData<[Task, Status]> {
	constructor(taskId: number) {
		super(
			async function getData(_options) {
				const taskPromise = loadTask(taskId);
				const statusId = await loadStatusForTask(taskId);

				if (statusId === null) {
					throw new Error(`Could not find task with ID ${taskId}`);
				}

				const status = await loadStatus(statusId);

				if (status === null) {
					throw new Error(`Could not find status with ID ${statusId}`);
				}

				const task = await taskPromise;
				if (task === null) {
					throw new Error(`Could not find task with ID ${taskId}`);
				}

				return [task, status];
			},
			{
				observeState(getDataArg, state, signal) {
				// Task listeners
					const taskChangeEntity = {
						type: ChangeEntityType.TASK,
						id: taskId,
					};

					const getData = () => getDataArg();

					if (state.type === AsyncActionStateType.ERROR) {
						addChangeListener(
							ChangeType.ADD,
							taskChangeEntity,
							getData,
							{ signal },
						);
					} else if (state.type === AsyncActionStateType.SUCCESS) {
						addChangeListener(
							ChangeType.CHANGE,
							taskChangeEntity,
							getData,
							{ signal },
						);

						addChangeListener(
							ChangeType.DELETE,
							taskChangeEntity,
							() => requestDBIdleCallback(getData, { signal, priority: 'low' }),
							{ signal },
						);
					}

					// Day task listeners for task status
					// TODO: Only care about day tasks for this task
					const dayTaskChangeEntity = {
						type: ChangeEntityType.DAY_TASK,
					};

					if (state.type === AsyncActionStateType.SUCCESS) {
						addChangeListener(
							ChangeType.ADD,
							dayTaskChangeEntity,
							getData,
							{ signal },
						);

						// Only care about status changes for day tasks
						addChangeListener(
							`${ChangeType.CHANGE}/status`,
							dayTaskChangeEntity,
							getData,
							{ signal },
						);

						addChangeListener(
							ChangeType.DELETE,
							dayTaskChangeEntity,
							() => requestDBIdleCallback(getData, { signal, priority: 'low' }),
							{ signal },
						);
					}
				},
			}
		);

		measureAction(`task ${taskId} with status`, this);
	}
}
