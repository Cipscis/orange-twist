import { AsyncActionStateType, LiveData } from 'utils/asyncAction';
import { measureAction } from 'dev/profiling';

import type { Status } from '../types';

import { ChangeEntityType, ChangeType } from './types';
import { addChangeListener } from './liveAccessManager';
import {
	loadStatusForTask,
	loadStatus,
} from './load';
import { requestDBIdleCallback } from './requestDBIdleCallback';

/**
 * Provides live access to a task's status, derived from its canonical day task.
 */
export class LiveStatusForTask extends LiveData<Status> {
	constructor(taskId: number) {
		super(
			async function getData(_options) {
				const statusId = await loadStatusForTask(taskId);

				if (statusId === null) {
					throw new Error(`Could not find task with ID ${taskId}`);
				}

				const status = await loadStatus(statusId);

				if (status === null) {
					throw new Error(`Could not find status with ID ${statusId}`);
				}

				return status;
			},
			{
				observeState(getDataArg, state, signal) {
				// Don't need to watch for status changes as they never change

					// TODO: Only care about day tasks for this task
					const dayTaskChangeEntity = {
						type: ChangeEntityType.DAY_TASK,
					};

					const getData = () => getDataArg();

					if (state.type === AsyncActionStateType.SUCCESS) {
						addChangeListener(
							ChangeType.ADD,
							dayTaskChangeEntity,
							getData,
							{ signal },
						);

						// Only care about status changes to day tasks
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

		measureAction(`status for task ${taskId}`, this);
	}
}
