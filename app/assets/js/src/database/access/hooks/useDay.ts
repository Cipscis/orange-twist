import { useMemo } from 'preact/hooks';

import {
	AsyncActionStateType,
	type AsyncActionState,
	LiveData,
	useAsyncAction,
} from 'utils/asyncAction';
import { measureAction } from 'dev/profiling';

import type { Day } from '../../types';

import { loadDay } from '../load';
import { ChangeEntityType, ChangeType } from '../types';
import { addChangeListener } from '../liveAccessManager';
import { requestDBIdleCallback } from '../requestDBIdleCallback';

/**
 * Attempts to load a specified day immediately, and reloads it if it is changed in the database. Provides an {@linkcode AsyncActionState} representing the state of that loading operation.
 */
export function useDay(dayId: number): AsyncActionState<Day> {
	const liveDay = useMemo(() => {
		const liveDay = new LiveData(
			async function getData(options) {
				const day = await loadDay(dayId);

				if (day === null) {
					throw new Error(`Could not find day with ID ${dayId}`);
				}

				return day;
			},
			{
				observeState(getData, state, signal) {
					const changeEntity = {
						type: ChangeEntityType.DAY,
						id: dayId,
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
			}
		);

		measureAction(`day ${dayId}`, liveDay);

		liveDay.observe();
		return liveDay;
	}, [dayId]);

	return useAsyncAction(liveDay);
}
