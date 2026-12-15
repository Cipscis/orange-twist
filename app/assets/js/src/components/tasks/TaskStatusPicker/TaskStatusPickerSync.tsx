import { h, type JSX } from 'preact';
import { useCallback } from 'preact/hooks';

import { SaveType } from 'database';
import { fireCommand } from 'registers/commands';
import { Command } from 'types/Command';

import * as ui from 'ui';

import { StatusPicker } from 'components/shared';

export interface TaskStatusPickerSyncProps {
	status: number;
	setStatus: (status: number) => Promise<void>;
	taskId: number;
}

/**
 * Renders a status picker for a task.
 */
export function TaskStatusPickerSync(props: TaskStatusPickerSyncProps): JSX.Element {
	const {
		status,
		setStatus,
		taskId,
	} = props;

	/**
	 * Ask for confirmation, then remove this task.
	 */
	const deleteTask = useCallback(async () => {
		if (!await ui.confirm(`Are you sure you want to delete this task?`)) {
			return;
		}

		fireCommand(Command.DATA_SAVE, [{
			type: SaveType.TASK_DELETE,
			id: taskId,
		}]);
	}, [taskId]);

	return <StatusPicker
		status={status}

		onStatusSelect={setStatus}
		deleteButtonTitle="Delete task"
		onDelete={deleteTask}
	/>;
}
