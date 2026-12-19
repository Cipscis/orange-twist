import { useMemo } from 'preact/hooks';

import {
	AsyncActionStateType,
	SettableLiveData,
	useSettableLiveData,
	type UseSettableLiveDataResult,
} from 'utils/asyncAction';
import { measureAction } from 'dev/profiling';

import { fireCommand } from 'registers/commands';
import { Command } from 'types/Command';

import { loadStatusForTask } from '../load';
import { ChangeEntityType, ChangeType } from '../types';
import { addChangeListener } from '../liveAccessManager';
import { SaveType } from '../SaveAction';
import { requestDBIdleCallback } from '../requestDBIdleCallback';

/**
 * Attempts to load a the status for a specified task immediately, and reloads it if it is changed in the database. Provides a {@linkcode UseSettableLiveDataResult} representing the state of that loading operation, also providing a setter method and the state of any set operation.
 */
export function useSettableStatusForTask(taskId: number): UseSettableLiveDataResult<number> {
	const settableStatusForTask = useMemo(() => {
		const settableStatusForTask = new SettableLiveData({
			optimistic: true,
			async getData(_options) {
				const status = await loadStatusForTask(taskId);

				if (status === null) {
					throw new Error(`Could not find task with ID ${taskId}`);
				}

				return status;
			},
			async setData(_options, status) {
				await fireCommand(Command.DATA_SAVE, [{
					type: SaveType.TASK_STATUS,
					id: taskId,
					status,
				}]);
			},
			observeState(getData, state, signal) {
				const dayTaskChangeEntity = {
					type: ChangeEntityType.DAY_TASK,
				};

				if (state.type === AsyncActionStateType.SUCCESS) {
					addChangeListener(
						ChangeType.ADD,
						dayTaskChangeEntity,
						() => getData(),
						{ signal },
					);

					// Only care about status changes for existing day tasks
					addChangeListener(
						`${ChangeType.CHANGE}/status`,
						dayTaskChangeEntity,
						() => getData(),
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
		});

		measureAction(`status for task ${taskId}`, settableStatusForTask.getter);

		settableStatusForTask.observe();
		return settableStatusForTask;
	}, [taskId]);

	return useSettableLiveData(settableStatusForTask);
}
