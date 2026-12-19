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

import type { Task } from '../../types';

import { loadTask } from '../load';
import { ChangeEntityType, ChangeType } from '../types';
import { addChangeListener } from '../liveAccessManager';
import { SaveType } from '../SaveAction';
import { requestDBIdleCallback } from '../requestDBIdleCallback';

/**
 * Attempts to load a specified task immediately, and reloads it if it is changed in the database. Provides a {@linkcode UseSettableLiveDataResult} representing the state of that loading operation, also providing a setter method and the state of any set operation.
 */
export function useSettableTask(taskId: number): UseSettableLiveDataResult<Task> {
	const settableTask = useMemo(() => {
		const settableTask = new SettableLiveData({
			optimistic: true,
			async getData(_options) {
				const task = await loadTask(taskId);

				if (task === null) {
					throw new Error(`Could not find task with ID ${taskId}`);
				}

				return task;
			},
			async setData(_options, task) {
				await fireCommand(Command.DATA_SAVE, [{
					type: SaveType.TASK,
					id: taskId,
					task,
				}]);
			},
			observeState(getData, state, signal) {
				const changeEntity = {
					type: ChangeEntityType.TASK,
					id: taskId,
				};

				if (state.type === AsyncActionStateType.ERROR) {
					addChangeListener(
						ChangeType.ADD,
						changeEntity,
						() => getData(),
						{ signal },
					);
				} else if (state.type === AsyncActionStateType.SUCCESS) {
					addChangeListener(
						ChangeType.CHANGE,
						changeEntity,
						() => getData(),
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
		});

		measureAction(`task ${taskId}`, settableTask.getter);

		settableTask.observe();
		return settableTask;
	}, [taskId]);

	return useSettableLiveData(settableTask);
}
