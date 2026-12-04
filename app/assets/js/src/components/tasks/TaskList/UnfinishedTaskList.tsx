import {
	h,
	Fragment,
	type JSX,
} from 'preact';
import { useCallback } from 'preact/hooks';

import { useSettableUnfinishedTaskIds } from 'database';

import { fireCommand } from 'registers/commands';
import { Command } from 'types/Command';

import { Button } from 'components/shared';

import { TaskList } from './TaskList';
import { TaskListLoader } from './TaskListLoader';

/**
 * Renders a {@linkcode TaskList} of all unfinished tasks.
 */
export function UnfinishedTaskList(): JSX.Element {
	const unfinishedTaskIdsState  = useSettableUnfinishedTaskIds();

	return <>
		<TaskListLoader
			taskIdsDataState={unfinishedTaskIdsState.getterState}
			setTaskIdOrder={unfinishedTaskIdsState.setData}
		/>

		<Button
			onClick={useCallback(() => fireCommand(Command.TASK_ADD_NEW), [])}
		>Add new task</Button>
	</>;
}
