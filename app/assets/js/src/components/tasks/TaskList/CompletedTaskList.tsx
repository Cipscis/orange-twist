import { h, type JSX } from 'preact';

import { useCompletedTaskIds } from 'database';

import type { TaskList } from './TaskList';
import { TaskListLoader } from './TaskListLoader';

/**
 * Renders a {@linkcode TaskList} of all completed tasks inside a disclosure.
 */
export function CompletedTaskList(): JSX.Element | null {
	const completedTaskIdsState  = useCompletedTaskIds();

	return <TaskListLoader
		taskIdsDataState={completedTaskIdsState}
	/>;
}
