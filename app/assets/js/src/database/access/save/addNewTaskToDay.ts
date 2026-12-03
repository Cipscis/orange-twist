import { SaveType, type SaveAction } from '../SaveAction';
import { addDayTask } from './addDayTask';
import { addTask } from './addTask';

/**
 * Adds a single task, and a day task for a specified day.
 */
export async function addNewTaskToDay(
	action: Extract<
		SaveAction, { type: typeof SaveType.TASK_ADD_WITH_DAY; }
	>,
	transaction: IDBTransaction
): Promise<void> {
	const taskId = await addTask({
		type: SaveType.TASK_ADD,
		task: action.task,
	}, transaction);

	await addDayTask({
		type: SaveType.DAY_TASK_ADD,
		dayTask: {
			day: action.dayId,
			task: taskId,
		},
	}, transaction);
}
