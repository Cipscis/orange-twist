import { updateDayTaskInternal } from '../../internal';

import { ChangeEntityType, ChangeType } from '../types';
import type { SaveAction, SaveType } from '../SaveAction';
import { noticeChange } from '../liveAccessManager';

/**
 * Save a single day task.
 */
export async function saveDayTask(
	action: Extract<
		SaveAction, { type: typeof SaveType.DAY_TASK; }
	>,
	transaction: IDBTransaction,
): Promise<void> {
	// Protect against extraneous and undefined properties
	const dayTaskToSave: Parameters<typeof updateDayTaskInternal>[1] = {
		id: action.id,
	};
	if (typeof action.dayTask.note !== 'undefined') {
		dayTaskToSave.note = action.dayTask.note;
	}
	if (typeof action.dayTask.sortIndex !== 'undefined') {
		dayTaskToSave.sortIndex = action.dayTask.sortIndex;
	}
	if (typeof action.dayTask.status !== 'undefined') {
		dayTaskToSave.status = action.dayTask.status;
	}
	if (typeof action.dayTask.summary !== 'undefined') {
		dayTaskToSave.summary = action.dayTask.summary;
	}

	await updateDayTaskInternal(transaction, dayTaskToSave);

	transaction.addEventListener('complete', () => {
		noticeChange(ChangeType.CHANGE, { type: ChangeEntityType.DAY_TASK, id: action.id });
	});
}
