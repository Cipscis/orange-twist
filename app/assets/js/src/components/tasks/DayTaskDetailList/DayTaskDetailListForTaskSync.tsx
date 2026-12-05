import {
	h,
	Fragment,
	type JSX,
} from 'preact';
import { useMemo } from 'preact/hooks';

import { groupAroundCurrent } from 'utils/groupAroundCurrent';

import { Accordion, AccordionScrollBehaviour } from 'components/shared';

import { DayTaskDetailListSync } from './DayTaskDetailListSync';

export interface DayTaskDetailListForTaskSyncProps {
	dayTaskIds: readonly number[];
	currentDayTaskId?: number;
}

/**
 * Renders a day tasks for a task in detail, broken into up to three lists for past, current, and future days.
 */
export function DayTaskDetailListForTaskSync(props: DayTaskDetailListForTaskSyncProps): JSX.Element {
	const {
		dayTaskIds,
		currentDayTaskId,
	} = props;

	// Open the current day task if possible, otherwise open the last one
	const currentDayTaskIndex = currentDayTaskId && dayTaskIds.findIndex((id) => id === currentDayTaskId);
	const openIndex = currentDayTaskIndex ?? dayTaskIds.length - 1;

	const [
		previousDayTaskIds,
		currentDayTaskIds,
		futureDayTaskIds,
	] = useMemo(
		() => groupAroundCurrent(dayTaskIds, openIndex),
		[dayTaskIds, openIndex],
	);

	return <>
		{previousDayTaskIds.length > 0 &&
			<Accordion
				summary={<h2 class="orange-twist__title">Previous days</h2>}
				class="orange-twist__section orange-twist__section--sticky-summary"
				scrollBehaviour={AccordionScrollBehaviour.ANCHOR_BOTTOM}
			>
				<DayTaskDetailListSync
					dayTaskIds={previousDayTaskIds}
					currentDayTaskId={currentDayTaskId}
				/>
			</Accordion>
		}
		{currentDayTaskIds.length > 0 &&
			<Accordion
				summary={<h2 class="orange-twist__title">Days</h2>}
				class="orange-twist__section"
				open
			>
				<DayTaskDetailListSync
					dayTaskIds={currentDayTaskIds}
					currentDayTaskId={currentDayTaskId}
				/>
			</Accordion>
		}
		{futureDayTaskIds.length > 0 &&
			<Accordion
				summary={<h2 class="orange-twist__title">Future days</h2>}
				class="orange-twist__section orange-twist__section--sticky-summary"
			>
				<DayTaskDetailListSync
					dayTaskIds={futureDayTaskIds}
					currentDayTaskId={currentDayTaskId}
				/>
			</Accordion>
		}
	</>;
}
