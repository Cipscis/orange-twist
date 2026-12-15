import type { Task } from '../../types';
import { ObjectStoreName } from '../../metadata';
import { getTaskInternal } from '../../internal';
import { getTransactionController } from '../TransactionController';

/**
 * Loads data from a single task.
 */
export async function loadTask(id: number): Promise<Task | null> {
	const transaction = await getTransactionController().requestTransaction([ObjectStoreName.TASK], 'readonly');

	const task = await getTaskInternal(transaction, id);

	return task;
}
