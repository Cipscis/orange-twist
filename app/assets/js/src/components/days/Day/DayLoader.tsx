import { h, type JSX } from 'preact';

import { AsyncActionStateType } from 'utils/asyncAction';
import type { useSettableDay } from 'database';

import {
	Notice,
	NoticeVariant,
} from 'components/shared';

import { DaySync, type DaySyncProps } from './DaySync';

export interface DayLoaderProps extends Omit<DaySyncProps, 'day' | 'setDay'> {
	dayDataState: ReturnType<typeof useSettableDay>;
}

/**
 * Renders an asynchronously loading {@linkcode DaySync} component, handling loading and error state.
 */
export function DayLoader(
	props: DayLoaderProps
): JSX.Element {
	const {
		dayDataState: dayDataState,
	} = props;

	if (dayDataState.getterState.type === AsyncActionStateType.INITIAL) {
		return <div class="day">
			<h3 class="day__heading">&nbsp;</h3>
		</div>;
	}

	if (dayDataState.getterState.type === AsyncActionStateType.ERROR) {
		return <div class="day">
			<h3 class="day__heading">
				<Notice
					variant={NoticeVariant.ERROR}
					message={dayDataState.getterState.error.message}
				/>
			</h3>
		</div>;
	}

	return <DaySync
		{...props}
		day={dayDataState.getterState.data}
		setDay={dayDataState.setData}
	/>;
}
