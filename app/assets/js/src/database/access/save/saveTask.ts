import { updateTaskInternal } from '../../internal';

import { ChangeEntityType, ChangeType } from '../types';
import type { SaveAction, SaveType } from '../SaveAction';
import { noticeChange } from '../liveAccessManager';

/**
 * Save data against a single task.
 */
export async function saveTask(
	action: Extract<
		SaveAction, { type: typeof SaveType.TASK; }
	>,
	transaction: IDBTransaction
): Promise<void> {
	// Protect against extraneous and undefined properties
	const taskToSave: Parameters<typeof updateTaskInternal>[1] = {
		id: action.id,
	};
	if (typeof action.task.name !== 'undefined') {
		taskToSave.name = action.task.name;
	}
	if (typeof action.task.note !== 'undefined') {
		taskToSave.note = action.task.note;
	}
	if (typeof action.task.sortIndex !== 'undefined') {
		taskToSave.sortIndex = action.task.sortIndex;
	}

	transaction.addEventListener('complete', () => {
		noticeChange(ChangeType.CHANGE, { type: ChangeEntityType.TASK, id: action.id });
	});

	return updateTaskInternal(transaction, taskToSave);
}
