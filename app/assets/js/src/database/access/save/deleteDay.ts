import { removeDayInternal } from '../../internal';

import { ChangeEntityType, ChangeType } from '../types';
import type { SaveAction, SaveType } from '../SaveAction';
import { noticeChange } from '../liveAccessManager';

/**
 * Delete a single day, and any day tasks referencing it.
 */
export async function deleteDay(
	action: Extract<
		SaveAction, { type: typeof SaveType.DAY_DELETE; }
	>,
	transaction: IDBTransaction,
): Promise<void> {
	const deletedDayTaskIds = await removeDayInternal(transaction, action.id);

	transaction.addEventListener('complete', () => {
		noticeChange(ChangeType.DELETE, { type: ChangeEntityType.DAY, id: action.id });
		for (const dayTaskId of deletedDayTaskIds) {
			noticeChange(ChangeType.DELETE, { type: ChangeEntityType.DAY_TASK, id: dayTaskId });
		}
	});
}
