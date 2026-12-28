import type {
	DefaultsFor,
	ExpandType,
	OptionalExcept,
} from 'twirly-types';

import { getIdbRequestPromise } from 'utils';

import { ObjectStoreName } from '../metadata';
import type { Task } from '../types';

import { getTaskInternal } from './getTaskInternal';
import { updateTaskInternal } from './updateTaskInternal';

/**
 * Takes an existing {@linkcode IDBTransaction} and adds a request to insert a new task to the task object store.
 *
 * @param transaction An {@linkcode IDBTransaction} with write permission and access to the {@linkcode ObjectStoreName.TASK} object store.
 * @param task The task object to insert.
 *
 * @returns A {@linkcode Promise} that resolves with the task's ID when it has been added.
 *
 * @throws Error if a task already exists with the specified ID.
 * @throws TypeError if the database returns a non-number key after adding.
 */
export async function addTaskInternal(
	transaction: IDBTransaction,
	task: ExpandType<
		OptionalExcept<
			Task,
			'name'
		>
	>
): Promise<Task['id']> {
	const taskOS = transaction.objectStore(ObjectStoreName.TASK);

	if (typeof task.id !== 'undefined') {
		const existingTask = await getTaskInternal(transaction, task.id);
		if (existingTask) {
			throw new Error(`Cannot add task - task already exists with ID ${task.id}`);
		}
	}

	const defaults = {
		note: '',
		sortIndex: null,
	} as const satisfies DefaultsFor<Omit<typeof task, 'id'>>;
	const taskWithDefaults = {
		...defaults,
		...task,
	};

	const request = taskOS.add(taskWithDefaults);

	const result = await getIdbRequestPromise(request);
	if (!(typeof result === 'number')) {
		throw new TypeError(`The key for a task should be a number. Received ${JSON.stringify(result, null, '\t')}`);
	}

	// If no sortIndex was specified, then update it to the inverse of the ID to make sure new tasks go at the top
	if (!('sortIndex' in task)) {
		await updateTaskInternal(transaction, { id: result, sortIndex: -result });
	}

	return result;
}
