import type { DefaultsFor } from 'utils/DefaultsFor';
import { DerivedEventTarget } from 'utils/DerivedEventTarget';

import {
	ChangeEntityType,
	ChangeType,
	type ChangeEntity,
	type QualifiedChangeEntity,
} from './types';
import { syncChange } from './syncManager';

/**
 * Internal record of {@linkcode DerivedEventTarget}s for various observable objects.
 */
export const eventTargetLookup = {
	[ChangeEntityType.DAY]: new Map<number | null, DerivedEventTarget>(),
	[ChangeEntityType.TASK]: new Map<number | null, DerivedEventTarget>(),
	[ChangeEntityType.DAY_TASK]: new Map<number | null, DerivedEventTarget>(),
	[ChangeEntityType.TEMPLATE]: new Map<number | null, DerivedEventTarget>(),
	[ChangeEntityType.IMAGE]: new Map<number | null, DerivedEventTarget>(),
};

/**
 * All listeners are also added to this target, so if an import happens everything can be refreshed.
 */
const importEventTarget = new EventTarget();

export interface NoticeChangeOptions {
	/**
	 * Whether or not to sync changes across other tabs via {@linkcode BroadcastChannel}.
	 *
	 * @default true
	 */
	sync?: boolean;
}

const defaults = {
	sync: true,
} as const satisfies DefaultsFor<NoticeChangeOptions>;

/**
 * Trigger an event tracking a type of change against a specified item, causing any listeners for that type of change against that item to fire.
 */
export function noticeChange<T extends ChangeEntityType>(
	eventType: ChangeType,
	entity: QualifiedChangeEntity<T>,
	options?: NoticeChangeOptions,
): void {
	const { sync } = {
		...defaults,
		...options,
	};

	const { type, id } = entity;

	const allChangeTarget = eventTargetLookup[type].get(null);
	if (allChangeTarget) {
		allChangeTarget.dispatchEvent(new Event(eventType));
	}

	const changeTarget = eventTargetLookup[type].get(id);
	if (changeTarget) {
		changeTarget.dispatchEvent(new Event(eventType));
	}

	if (sync) {
		syncChange([eventType, entity]);
	}
}

/**
 * Trigger deletion, then addition of every sort of item, since an import means an entirely new set of data.
 */
export function noticeImport(options?: NoticeChangeOptions): void {
	const { sync } = {
		...defaults,
		...options,
	};

	// Delete everything, then change everything, then add everything
	for (const changeType of [
		ChangeType.DELETE,
		ChangeType.CHANGE,
		ChangeType.ADD,
	]) {
		importEventTarget.dispatchEvent(new Event(changeType));
	}

	if (sync) {
		syncChange('import');
	}
}

/**
 * Adds a listener for a specified type of change against a particular item or type of item.
 */
export function addChangeListener<T extends ChangeEntityType>(
	eventType: ChangeType,
	{ type, id }: ChangeEntity<T>,
	callback: (e: Event) => void,
	options?: AddEventListenerOptions,
): void {
	const changeTargetId = id ?? null;
	const changeTarget = eventTargetLookup[type].getOrInsert(
		changeTargetId,
		new DerivedEventTarget(),
	);

	changeTarget.addEventListener(eventType, callback, options);
	importEventTarget.addEventListener(eventType, callback, options);
}

/**
 * Removes a listener for a specified type of change against a particular item or type of item.
 */
export function removeChangeListener<T extends ChangeEntityType>(
	eventType: ChangeType,
	{ type, id }: ChangeEntity<T>,
	callback: (e: Event) => void,
): void {
	const changeTargetId = id ?? null;
	const changeTarget = eventTargetLookup[type].get(changeTargetId);
	if (!changeTarget) {
		return;
	}

	changeTarget.removeEventListener(eventType, callback);
	importEventTarget.removeEventListener(eventType, callback);
}
