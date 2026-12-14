import { h, type JSX } from 'preact';
import { useCallback } from 'preact/hooks';

import { IconName } from 'types/IconName';

import { SaveType, type Task } from 'database';
import { getTaskDetailUrl } from 'navigation';
import { fireCommand } from 'registers/commands';
import { Command } from 'types/Command';

import * as ui from 'ui';

import { IconButton } from 'components/shared';
import { TaskStatusPickerSync } from '../../TaskStatusPicker';
import { SettableTaskNameSync } from '../../SettableTaskName';

export interface TaskSyncProps {
	task: Task;
	setTask: (data: Partial<Task>) => Promise<void>;
	status: number;
	setStatus: (status: number) => Promise<void>;
}

/**
 * Renders a brief view of a task. Allows its status to be changed, and its name to be updated. Also renders a link to the task's detail view.
 */
export function TaskSync(props: TaskSyncProps): JSX.Element {
	const {
		task,
		setTask,
		status,
		setStatus,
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
			id: task.id,
		}]);
	}, [task.id]);

	return <div class="task">
		<TaskStatusPickerSync
			status={status}
			setStatus={setStatus}
			deleteTask={deleteTask}
		/>
		<IconButton
			href={getTaskDetailUrl(task.id)}
			title="View task"
			icon={IconName.FILE}
		/>
		<SettableTaskNameSync
			task={task}
			setData={setTask}
		/>
	</div>;
}
