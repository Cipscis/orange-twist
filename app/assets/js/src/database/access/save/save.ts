import { assertAllUnionMembersHandled } from 'utils/assertAllUnionMembersHandled';
import { createImageHash } from 'utils/createImageHash';

import { ObjectStoreName } from '../../metadata';

import { SaveType, type SaveAction } from '../SaveAction';
import { getTransactionController } from '../TransactionController';

import {
	saveTask,
	saveTaskStatus,
	saveTaskStatusForDate,
	addTask,
	addNewTaskToDay,
	deleteTask,
	saveDayTask,
	addDayTask,
	deleteDayTask,
	saveDay,
	addDay,
	deleteDay,
	saveTemplate,
	addTemplate,
	deleteTemplate,
	addImage,
} from '../save';

/**
 * Process any number of {@linkcode SaveAction}s.
 */
export async function save(actions: readonly SaveAction[]): Promise<void> {
	if (actions.length === 0) {
		return;
	}

	// Any images being added or updated need their hashes generated before requesting a transaction
	const actionHashes = new WeakMap<SaveAction, string>();
	const promises: Promise<void>[] = [];
	for (const action of actions) {
		if (action.type === SaveType.IMAGE_ADD) {
			promises.push(
				createImageHash(action.image.file).then(
					(hash) => {
						actionHashes.set(action, hash);
					}
				)
			);
		}
	}
	if (promises.length) {
		await Promise.all(promises);
	}

	const objectStores = gatherTransactionRequirements(actions);
	const transaction = await getTransactionController().requestTransaction(objectStores, 'readwrite');

	for (const action of actions) {
		if (action.type === SaveType.TASK) {
			saveTask(action, transaction);
		} else if (action.type === SaveType.TASK_STATUS) {
			saveTaskStatus(action, transaction);
		} else if (action.type === SaveType.TASK_STATUS_FOR_DATE) {
			saveTaskStatusForDate(action, transaction);
		} else if (action.type === SaveType.TASK_ADD) {
			addTask(action, transaction);
		} else if (action.type === SaveType.TASK_ADD_WITH_DAY) {
			addNewTaskToDay(action, transaction);
		} else if (action.type === SaveType.TASK_DELETE) {
			deleteTask(action, transaction);
		} else if (action.type === SaveType.DAY_TASK) {
			saveDayTask(action, transaction);
		} else if (action.type === SaveType.DAY_TASK_ADD) {
			addDayTask(action, transaction);
		} else if (action.type === SaveType.DAY_TASK_DELETE) {
			deleteDayTask(action, transaction);
		} else if (action.type === SaveType.DAY) {
			saveDay(action, transaction);
		} else if (action.type === SaveType.DAY_ADD) {
			addDay(action, transaction);
		} else if (action.type === SaveType.DAY_DELETE) {
			deleteDay(action, transaction);
		} else if (action.type === SaveType.TEMPLATE) {
			saveTemplate(action, transaction);
		} else if (action.type === SaveType.TEMPLATE_ADD) {
			addTemplate(action, transaction);
		} else if (action.type === SaveType.TEMPLATE_DELETE) {
			deleteTemplate(action, transaction);
		} else if (action.type === SaveType.IMAGE_ADD) {
			const hash = actionHashes.get(action);
			if (typeof hash === 'undefined') {
				throw new Error(`No hash has been generated for image to be added`);
			}
			addImage(action, hash, transaction);
		} else {
			assertAllUnionMembersHandled(action);
		}
	}

	const {
		promise,
		resolve,
		reject,
	} = Promise.withResolvers<void>();

	transaction.addEventListener('complete', () => resolve());
	transaction.addEventListener('abort', () => reject(transaction.error));
	transaction.addEventListener('error', () => reject(transaction.error));

	return promise;
}

/**
 * For a given set of {@linkcode SaveAction}s, gather the required object stores needed to process them all.
 */
function gatherTransactionRequirements(
	actions: readonly SaveAction[]
): Iterable<ObjectStoreName> {
	// Gather requirements
	const objectStores = new Set<ObjectStoreName>();
	for (const action of actions) {
		if (
			action.type === SaveType.TASK ||
			action.type === SaveType.TASK_ADD
		) {
			objectStores.add(ObjectStoreName.TASK);
		} else if (action.type === SaveType.TASK_DELETE) {
			objectStores.add(ObjectStoreName.TASK);
			objectStores.add(ObjectStoreName.DAY_TASK);
		} else if (action.type === SaveType.DAY_TASK) {
			objectStores.add(ObjectStoreName.DAY_TASK);
			objectStores.add(ObjectStoreName.STATUS);
		} else if (
			action.type === SaveType.DAY_TASK_ADD ||
			action.type === SaveType.TASK_ADD_WITH_DAY ||
			action.type === SaveType.TASK_STATUS ||
			action.type === SaveType.TASK_STATUS_FOR_DATE
		) {
			objectStores.add(ObjectStoreName.DAY_TASK);
			objectStores.add(ObjectStoreName.DAY);
			objectStores.add(ObjectStoreName.TASK);
			objectStores.add(ObjectStoreName.STATUS);
		} else if (action.type === SaveType.DAY_TASK_DELETE) {
			objectStores.add(ObjectStoreName.DAY_TASK);
		} else if (
			action.type === SaveType.DAY ||
			action.type === SaveType.DAY_ADD
		) {
			objectStores.add(ObjectStoreName.DAY);
		} else if (action.type === SaveType.DAY_DELETE) {
			objectStores.add(ObjectStoreName.DAY);
			objectStores.add(ObjectStoreName.DAY_TASK);
		} else if (
			action.type === SaveType.TEMPLATE ||
			action.type === SaveType.TEMPLATE_ADD ||
			action.type === SaveType.TEMPLATE_DELETE
		) {
			objectStores.add(ObjectStoreName.TEMPLATE);
		} else if (action.type === SaveType.IMAGE_ADD) {
			objectStores.add(ObjectStoreName.IMAGE);
		} else {
			assertAllUnionMembersHandled(action);
		}
	}

	return Array.from(objectStores);
}
