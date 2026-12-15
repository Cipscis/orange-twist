import type { Task } from '../../types';

import { ObjectStoreName } from '../../metadata';
import { getAllTasksInternal } from '../../internal';

import { getTransactionController } from '../TransactionController';

/**
 * Loads data from all tasks, sorted according to their `sortIndex` property.
 */
export async function loadAllTasks(): Promise<Task[]> {
	const transaction = await getTransactionController().requestTransaction([ObjectStoreName.TASK], 'readonly');

	const tasks = await getAllTasksInternal(transaction);

	return tasks;
}
