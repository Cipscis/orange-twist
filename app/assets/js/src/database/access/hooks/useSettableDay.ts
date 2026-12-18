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

import type { Day } from '../../types';

import { loadDay } from '../load';
import { ChangeEntityType, ChangeType } from '../types';
import { addChangeListener } from '../liveAccessManager';
import { SaveType } from '../SaveAction';
import { requestDBIdleCallback } from '../requestDBIdleCallback';

/**
 * Attempts to load a specified day immediately, and reloads it if it is changed in the database. Provides a {@linkcode UseSettableLiveDataResult} representing the state of that loading operation, also providing a setter method and the state of any set operation.
 */
export function useSettableDay(dayId: number): UseSettableLiveDataResult<Day> {
	const settableDay = useMemo(() => {
		const settableDay = new SettableLiveData({
			optimistic: true,
			async getData(_options) {
				const day = await loadDay(dayId);

				if (day === null) {
					throw new Error(`Could not find day with ID ${dayId}`);
				}

				return day;
			},
			async setData(_options, day) {
				await fireCommand(Command.DATA_SAVE, [{
					type: SaveType.DAY,
					id: dayId,
					day,
				}]);
			},
			observeState(getData, state, signal) {
				const changeEntity = {
					type: ChangeEntityType.DAY,
					id: dayId,
				};

				if (settableDay.getter.state.type === AsyncActionStateType.ERROR) {
					addChangeListener(
						ChangeType.ADD,
						changeEntity,
						() => getData(),
						{ signal },
					);
				} else if (settableDay.getter.state.type === AsyncActionStateType.SUCCESS) {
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

		measureAction(`day ${dayId}`, settableDay.getter);

		settableDay.observe();

		return settableDay;
	}, [dayId]);

	return useSettableLiveData(settableDay);
}
