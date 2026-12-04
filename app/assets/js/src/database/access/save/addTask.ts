import { addTaskInternal } from '../../internal';

import { ChangeEntityType, ChangeType } from '../types';
import type { SaveAction, SaveType } from '../SaveAction';
import { noticeChange } from '../liveAccessManager';

/**
 * Adds a single task.
 */
export async function addTask(
	action: Extract<
		SaveAction, { type: typeof SaveType.TASK_ADD; }
	>,
	transaction: IDBTransaction
): Promise<number> {
	const taskId = await addTaskInternal(transaction, action.task);

	transaction.addEventListener('complete', () => {
		noticeChange(ChangeType.ADD, { type: ChangeEntityType.TASK, id: taskId });
	});

	return taskId;
}
