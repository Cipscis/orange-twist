import { AsyncActionStateType, LiveData } from 'utils/asyncAction';
import { measureAction } from 'dev/profiling';

import type { Status } from '../types';

import { ChangeEntityType, ChangeType } from './types';
import { addChangeListener } from './liveAccessManager';
import {
	loadStatusForTask,
	loadStatus,
} from './load';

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
					const changeEntity = {
						type: ChangeEntityType.DAY_TASK,
					};

					const getData = () => getDataArg();

					if (state.type === AsyncActionStateType.SUCCESS) {
						addChangeListener(
							ChangeType.ADD,
							changeEntity,
							getData,
							{ signal },
						);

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
			}
		);

		if (__IS_DEV__) {
			measureAction(`status for task ${taskId}`, this);
		}
	}
}
