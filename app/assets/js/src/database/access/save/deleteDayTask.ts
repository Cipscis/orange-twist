import { removeDayTaskInternal } from '../../internal';

import { ChangeEntityType, ChangeType } from '../types';
import type { SaveAction, SaveType } from '../SaveAction';
import { noticeChange } from '../liveAccessManager';

/**
 * Deletes a single day task.
 */
export async function deleteDayTask(
	action: Extract<
		SaveAction, { type: typeof SaveType.DAY_TASK_DELETE; }
	>,
	transaction: IDBTransaction
): Promise<void> {
	await removeDayTaskInternal(transaction, action.id);

	transaction.addEventListener('complete', () => {
		noticeChange(ChangeType.DELETE, { type: ChangeEntityType.DAY_TASK, id: action.id });
	});
}
