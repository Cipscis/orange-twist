import {
	useEffect,
	useMemo,
	useState,
} from 'preact/hooks';

import {
	type AsyncActionState,
	LiveData,
} from 'utils/asyncAction';
import { measureAction } from 'dev/profiling';

import type { Status } from '../../types';
import { loadAllStatuses } from '../load';

// An in-memory cache of statuses, used to load directly into success state if it's already been fetched
let statuses: readonly Status[] | null = null;

/**
 * Once loaded once, the same {@linkcode LiveData} is reused across all uses.
 */
let liveStatusesGlobal: LiveData<readonly Status[]> | null = null;

/**
 * Attempts to load all statuses immediately. Provides an {@linkcode AsyncActionState} representing the state of that loading operation.
 */
export function useAllStatuses(): AsyncActionState<readonly Status[]> {
	const liveStatuses = useMemo(() => {
		if (liveStatusesGlobal !== null) {
			return liveStatusesGlobal;
		}

		liveStatusesGlobal = new LiveData(
			async function getData(_options) {
				if (statuses === null) {
					statuses = await loadAllStatuses();
				}
				return statuses;
			},
			// No need to re-fetch status data, because it never changes
		);

		measureAction('all statuses', liveStatusesGlobal);

		liveStatusesGlobal.observe();
		return liveStatusesGlobal;
	}, []);

	// Replicate most of useAsyncAction, but without cleanup since the same LiveData is reused across components so shouldn't be aborted etc.
	const [state, setState] = useState(liveStatuses.state);

	// Add necessary event listeners to update state
	useEffect(() => {
		const controller = new AbortController();
		const { signal } = controller;

		liveStatuses.addEventListener(
			'loadstart',
			() => setState(liveStatuses.state),
			{ signal },
		);

		liveStatuses.addEventListener(
			'loadend',
			() => setState(liveStatuses.state),
			{ signal },
		);

		return () => controller.abort();
	}, [liveStatuses]);

	return state;
}
