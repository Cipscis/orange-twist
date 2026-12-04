import { addDayInternal } from '../../internal';

import { noticeChange } from '../liveAccessManager';
import type { SaveAction, SaveType } from '../SaveAction';
import { ChangeEntityType, ChangeType } from '../types';

/**
 * Add a new day.
 */
export async function addDay(
	action: Extract<
		SaveAction, { type: typeof SaveType.DAY_ADD; }
	>,
	transaction: IDBTransaction,
): Promise<number> {
	const dayId = await addDayInternal(transaction, action.day);

	transaction.addEventListener('complete', () => {
		noticeChange(ChangeType.ADD, { type: ChangeEntityType.DAY, id: dayId });
	});

	return dayId;
}
