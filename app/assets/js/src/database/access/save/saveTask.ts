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

	const derivedEvents: ChangeType[] = [];
	if (typeof action.task.name !== 'undefined') {
		taskToSave.name = action.task.name;
		derivedEvents.push(`${ChangeType.CHANGE}/name`);
	}
	if (typeof action.task.note !== 'undefined') {
		taskToSave.note = action.task.note;
		derivedEvents.push(`${ChangeType.CHANGE}/note`);
	}
	if (typeof action.task.sortIndex !== 'undefined') {
		taskToSave.sortIndex = action.task.sortIndex;
		derivedEvents.push(`${ChangeType.CHANGE}/sortIndex`);
	}
	const eventName = derivedEvents.length === 1 ? derivedEvents[0] : ChangeType.CHANGE;

	transaction.addEventListener('complete', () => {
		noticeChange(eventName, { type: ChangeEntityType.TASK, id: action.id });
	});

	return updateTaskInternal(transaction, taskToSave);
}
