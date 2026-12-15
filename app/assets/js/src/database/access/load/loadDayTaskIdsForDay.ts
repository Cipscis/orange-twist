import { ObjectStoreName } from '../../metadata';
import { getDayTasksForDayInternal } from '../../internal';

import { getTransactionController } from '../TransactionController';

/**
 * Loads all day task IDs for a given day, sorted by their sort index.
 */
export async function loadDayTaskIdsForDay(
	id: number,
): Promise<readonly number[]> {
	const transaction = await getTransactionController().requestTransaction([ObjectStoreName.DAY_TASK], 'readonly');

	const dayTasks = await getDayTasksForDayInternal(transaction, id);
	const dayTaskIds = dayTasks.map(({ id }) => id);

	return dayTaskIds;
}
