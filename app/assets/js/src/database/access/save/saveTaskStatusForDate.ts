import {
	getDayByDateInternal,
	getDayTaskForDayAndTaskInternal,
} from '../../internal';

import { SaveType, type SaveAction } from '../SaveAction';
import { addDay } from './addDay';
import { saveDayTask } from './saveDayTask';
import { addDayTask } from './addDayTask';

/**
 * Sets the status for a task against a specified date. This is saved to a day task against this task and the day for the specified date. This operation will try to create a day for the specified date if it doesn't already exist, and may also involve creating a day task.
 */
export async function saveTaskStatusForDate(
	action: Extract<
		SaveAction, { type: typeof SaveType.TASK_STATUS_FOR_DATE; }
	>,
	transaction: IDBTransaction
): Promise<void> {
	// Try to get the current day
	let todayId = (await getDayByDateInternal(transaction, action.day))?.id ?? null;

	if (todayId === null) {
		// If today doesn't exist, create it
		todayId = await addDay({
			type: SaveType.DAY_ADD,
			day: {
				...action.day,
				note: '',
			},
		}, transaction);
	}

	// Try to get the day task for this task today
	const dayTask = await getDayTaskForDayAndTaskInternal(transaction, {
		day: todayId,
		task: action.id,
	});

	if (dayTask) {
		// If the day task already exists, apply the right status
		await saveDayTask({
			type: SaveType.DAY_TASK,
			id: dayTask.id,
			dayTask: { status: action.status },
		}, transaction);
		return;
	}

	// Otherwise, create a new day task with the right status
	await addDayTask({
		type: SaveType.DAY_TASK_ADD,
		dayTask: {
			day: todayId,
			task: action.id,
			status: action.status,
		},
	}, transaction);
}
