import { removeTaskInternal } from '../../internal';

import { ChangeEntityType, ChangeType } from '../types';
import type { SaveAction, SaveType } from '../SaveAction';
import { noticeChange } from '../liveAccessManager';

/**
 * Delete a single task, and any day tasks referencing it.
 */
export async function deleteTask(
	action: Extract<
		SaveAction, { type: typeof SaveType.TASK_DELETE; }
	>,
	transaction: IDBTransaction
): Promise<void> {
	const deletedDayTaskIds = await removeTaskInternal(transaction, action.id);

	transaction.addEventListener('complete', () => {
		noticeChange(ChangeType.DELETE, { type: ChangeEntityType.TASK, id: action.id });
		for (const dayTaskId of deletedDayTaskIds) {
			noticeChange(ChangeType.DELETE, { type: ChangeEntityType.DAY_TASK, id: dayTaskId });
		}
	});
}
