import { addDayTaskInternal } from '../../internal';

import { ChangeEntityType, ChangeType } from '../types';
import type { SaveAction, SaveType } from '../SaveAction';
import { noticeChange } from '../liveAccessManager';

/**
 * Adds a single day task.
 */
export async function addDayTask(
	action: Extract<
		SaveAction, { type: typeof SaveType.DAY_TASK_ADD; }
	>,
	transaction: IDBTransaction
): Promise<number> {
	const dayTaskId = await addDayTaskInternal(transaction, action.dayTask);

	transaction.addEventListener('complete', () => {
		noticeChange(ChangeType.ADD, { type: ChangeEntityType.DAY_TASK, id: dayTaskId });
	});

	return dayTaskId;
}
