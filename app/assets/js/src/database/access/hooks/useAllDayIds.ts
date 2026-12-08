import { useMemo } from 'preact/hooks';

import {
	AsyncActionStateType,
	type AsyncActionState,
	LiveData,
	useAsyncAction,
} from 'utils/asyncAction';
import { measureAction } from 'dev/profiling';

import { ChangeEntityType, ChangeType } from '../types';
import { addChangeListener } from '../liveAccessManager';
import { loadAllDays } from '../load';

/**
 * Attempts to load the IDs of all days immediately, sorted chronologically. Provides an {@linkcode AsyncActionState} representing the state of that loading operation.
 */
export function useAllDayIds(): AsyncActionState<readonly number[]> {
	const liveAllDayIds = useMemo(() => {
		const liveAllDayIds = new LiveData(
			async function getData(_options) {
				const allDays = await loadAllDays();
				const allDayIds = allDays.map(({ id }) => id);
				return allDayIds;
			},
			{
				observe(getData, signal) {
					addChangeListener(
						ChangeType.ADD,
						{ type: ChangeEntityType.DAY },
						() => getData(),
						{ signal },
					);
				},
				observeState(getData, state, signal) {
					if (state.type === AsyncActionStateType.SUCCESS) {
						for (const id of state.data) {
							addChangeListener(
								ChangeType.DELETE,
								{ type: ChangeEntityType.DAY, id },
								() => getData(),
								{ signal },
							);
						}
					}
				},
			}
		);

		if (__IS_DEV__) {
			measureAction('all day IDs', liveAllDayIds);
		}

		liveAllDayIds.observe();
		return liveAllDayIds;
	}, []);

	return useAsyncAction(liveAllDayIds);
}
