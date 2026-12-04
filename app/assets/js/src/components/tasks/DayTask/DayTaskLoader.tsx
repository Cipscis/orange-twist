import { h, type JSX } from 'preact';

import { AsyncActionStateType } from 'utils/asyncAction';

import type { useSettableDayTask } from 'database';

import {
	IconButton,
	IconButtonLoader,
	InlineNoteLoader,
	Notice,
	NoticeVariant,
} from 'components/shared';
import { DayTaskSync } from './DayTaskSync';

export interface DayTaskLoaderProps {
	dayTaskDataState: ReturnType<typeof useSettableDayTask>;
}

/**
 * Handles the loading, error, and success states for asynchronously retrieving day task information. If day task information is loaded, uses it to render that day task.
 */
export function DayTaskLoader(props: DayTaskLoaderProps): JSX.Element {
	const {
		dayTaskDataState,
	} = props;

	if (dayTaskDataState.getterState.type === AsyncActionStateType.INITIAL) {
		return <div class="task" aria-busy>
			<IconButtonLoader />
			<IconButtonLoader />
			<InlineNoteLoader />
		</div>;
	}

	if (dayTaskDataState.getterState.type === AsyncActionStateType.ERROR) {
		return <Notice
			variant={NoticeVariant.ERROR}
			message={dayTaskDataState.getterState.error.message}
		/>;
	}

	return <DayTaskSync
		dayTask={dayTaskDataState.getterState.data}
		setDayTask={dayTaskDataState.setData}
	/>;
}
