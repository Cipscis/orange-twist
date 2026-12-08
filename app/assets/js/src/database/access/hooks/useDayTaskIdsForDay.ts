import { useMemo } from 'preact/hooks';

import {
	AsyncActionStateType,
	type AsyncActionState,
	LiveData,
	useAsyncAction,
} from 'utils/asyncAction';
import { measureAction } from 'dev/profiling';

import { loadDayTaskIdsForDay } from '../load';
import { ChangeEntityType, ChangeType } from '../types';
import { addChangeListener } from '../liveAccessManager';

/**
 * Attempts to load a list of all day task IDs for a given day. Provides an {@linkcode AsyncActionState} representing the state of that loading operation.
 */
export function useDayTaskIdsForDay(dayId: number): AsyncActionState<readonly number[]> {
	const liveDayTaskIds = useMemo(() => {
		const liveDayTaskIds = new LiveData(
			function getData(_options) {
				return loadDayTaskIdsForDay(dayId);
			},
			{
				observe(getData, signal) {
				// TODO: Limit refreshes to when the day task is for this day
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
						// TODO: Limit refreshes to when the day task's sortIndex was updated
							addChangeListener(
								ChangeType.CHANGE,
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
			measureAction(`day task IDs for day ${dayId}`, liveDayTaskIds);
		}

		liveDayTaskIds.observe();
		return liveDayTaskIds;
	}, [dayId]);

	return useAsyncAction(liveDayTaskIds);
}
