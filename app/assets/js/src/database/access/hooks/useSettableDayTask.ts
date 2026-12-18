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

import type { DayTask } from '../../types';

import { loadDayTask } from '../load';
import { ChangeEntityType, ChangeType } from '../types';
import { addChangeListener } from '../liveAccessManager';
import { SaveType } from '../SaveAction';
import { requestDBIdleCallback } from '../requestDBIdleCallback';

/**
 * Attempts to load a specified day task immediately, and reloads it if it is changed in the database. Provides a {@linkcode UseSettableLiveDataResult} representing the state of that loading operation, also providing a setter method and the state of any set operation.
 */
export function useSettableDayTask(dayTaskId: number): UseSettableLiveDataResult<DayTask> {
	const settableDayTask = useMemo(() => {
		const settableDayTask = new SettableLiveData({
			optimistic: true,
			async getData(_options) {
				const dayTask = await loadDayTask(dayTaskId);

				if (dayTask === null) {
					throw new Error(`Could not find day task with ID ${dayTaskId}`);
				}

				return dayTask;
			},
			async setData(_options, dayTask) {
				await fireCommand(Command.DATA_SAVE, [{
					type: SaveType.DAY_TASK,
					id: dayTaskId,
					dayTask,
				}]);
			},
			observeState(getData, state, signal) {
				const changeEntity = {
					type: ChangeEntityType.DAY_TASK,
					id: dayTaskId,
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

		measureAction(`day task ${dayTaskId}`, settableDayTask.getter);

		settableDayTask.observe();
		return settableDayTask;
	}, [dayTaskId]);

	return useSettableLiveData(settableDayTask);
}
