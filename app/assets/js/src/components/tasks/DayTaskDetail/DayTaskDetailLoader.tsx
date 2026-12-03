import { h, type JSX } from 'preact';

import { AsyncActionStateType } from 'utils/asyncAction';

import type { useSettableDayTask } from 'database';

import {
	Loader,
	Notice,
	NoticeVariant,
} from 'components/shared';
import { DayTaskDetailSync, type DayTaskDetailSyncProps } from './DayTaskDetailSync';

export interface DayTaskDetailLoaderProps extends Omit<DayTaskDetailSyncProps, 'dayTask' | 'setDayTask'> {
	dayTaskDataState: ReturnType<typeof useSettableDayTask>;
}

/**
 * Handles the loading, error, and success states for asynchronously retrieving day task information. If day task information is loaded, uses it to render that day task in detail.
 */
export function DayTaskDetailLoader(props: DayTaskDetailLoaderProps): JSX.Element {
	const {
		dayTaskDataState,
		open,
	} = props;

	if (dayTaskDataState.getterState.type === AsyncActionStateType.INITIAL) {
		return <div class="day">
			<h3 class="day__heading">&nbsp;</h3>
		</div>;
	}

	if (dayTaskDataState.getterState.type === AsyncActionStateType.ERROR) {
		return <Notice
			variant={NoticeVariant.ERROR}
			message={dayTaskDataState.getterState.error.message}
		/>;
	}

	return <DayTaskDetailSync
		{...props}
		dayTask={dayTaskDataState.getterState.data}
		setDayTask={dayTaskDataState.setData}
		open={open}
	/>;
}
