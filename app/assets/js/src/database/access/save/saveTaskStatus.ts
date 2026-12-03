import { getCurrentDate } from 'utils';

import { SaveType, type SaveAction } from '../SaveAction';
import { saveTaskStatusForDate } from './saveTaskStatusForDate';

/**
 * Sets the status for a task. This is saved to a day task against this task and the current day. This operation will try to create the current day if it doesn't already exist, and may also involve creating a day task.
 */
export async function saveTaskStatus(
	action: Extract<
		SaveAction, { type: typeof SaveType.TASK_STATUS; }
	>,
	transaction: IDBTransaction
): Promise<void> {
	// Try to get the current day
	const currentDate = getCurrentDate();

	await saveTaskStatusForDate({
		type: SaveType.TASK_STATUS_FOR_DATE,
		id: action.id,
		status: action.status,
		day: currentDate,
	}, transaction);
}
