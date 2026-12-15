import { h, type JSX } from 'preact';

import {
	AsyncActionStateType,
	combineAsyncActionStates,
	type AsyncActionState,
} from 'utils/asyncAction';
import type { Day } from 'database';

import { Loader } from 'components/shared';

import { AllDaysSync } from './AllDaysSync';

export interface AllDaysLoaderProps {
	dayIdsDataState: AsyncActionState<readonly number[]>;
	currentDayDataState: AsyncActionState<Day>;
}

/**
 * Renders an asynchronously loading {@linkcode AllDaysSync} component, handling loading and error state.
 */
export function AllDaysLoader(
	props: AllDaysLoaderProps
): JSX.Element {
	const {
		dayIdsDataState,
		currentDayDataState,
	} = props;

	const combinedState = combineAsyncActionStates(
		dayIdsDataState,
		currentDayDataState,
	);

	return <section class="orange-twist__section">
		{
			(combinedState.type === AsyncActionStateType.INITIAL) &&
			<Loader />
		}
		{
			combinedState.type === AsyncActionStateType.SUCCESS &&
			<AllDaysSync
				dayIds={combinedState.data[0]}
				currentDay={combinedState.data[1]}
			/>
		}
		{/* Error state handled by `useAllDays` */}
	</section>;
}
