import { getIdbRequestPromise } from 'utils';

import { IndexName, ObjectStoreName } from '../metadata';
import type { DayTask } from '../types';
import { sortDaysChronologically } from '../utils';

import { dayCache } from './cache';

/**
 * Takes an existing {@linkcode IDBTransaction} and adds a request to get all day tasks for a specified task.
 *
 * @param transaction An {@linkcode IDBTransaction} with read permission and access to the {@linkcode ObjectStoreName.DAY} and {@linkcode ObjectStoreName.DAY_TASK} object stores.
 * @param taskId The ID of the task whose day tasks should be retrieved.
 *
 * @returns A {@linkcode Promise} that resolves with an array containing all day tasks linked to the specified task, sorted chronologically according to their days.
 */
export async function getDayTasksForTaskInternal(
	transaction: IDBTransaction,
	taskId: number,
): Promise<
	DayTask[]
> {
	const dayTaskOS = transaction.objectStore(ObjectStoreName.DAY_TASK);
	const dayTaskByTask = dayTaskOS.index(IndexName.DAY_TASK_TASK);

	// This type assertion is safe because of other controls around what can be inserted into the database
	const dayTasksRequest = dayTaskByTask.getAll(taskId) as IDBRequest<
		DayTask[]
	>;

	const dayTasks = await getIdbRequestPromise(dayTasksRequest);
	if (dayTasks.length <= 1) {
		return dayTasks;
	}

	const daysToGet = dayTasks.map(({ day }) => day);
	const days = await dayCache.getCached(daysToGet, transaction);

	// Sort days chronologically, then apply that sorting to the day tasks by looking up which one has which day
	const sortedDays = (
		// This type assertion is safe because we only asked for days already referenced in the database, therefore we can be confident they were found
		days as (typeof days[number] & {})[]
	).toSorted(sortDaysChronologically);
	const sortedDayTasks = sortedDays.map(
		// This non-null assertion is safe because we looked up the days from the day tasks, so a day task for each day must exist
		({ id: dayId }) => dayTasks.find(({ day }) => day === dayId)!
	);

	return sortedDayTasks;
}
