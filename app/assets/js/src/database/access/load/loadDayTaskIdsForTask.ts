import { ObjectStoreName } from '../../metadata';
import { getDayTasksForTaskInternal } from '../../internal';

import { getTransactionController } from '../TransactionController';

/**
 * Loads all day task IDs for a given task, sorted chronologically by their days.
 */
export async function loadDayTaskIdsForTask(
	id: number,
): Promise<readonly number[]> {
	const transaction = await getTransactionController().requestTransaction([
		ObjectStoreName.DAY,
		ObjectStoreName.DAY_TASK,
	], 'readonly');

	const dayTasks = await getDayTasksForTaskInternal(transaction, id);
	const dayTaskIds = dayTasks.map(({ id }) => id);

	return dayTaskIds;
}
