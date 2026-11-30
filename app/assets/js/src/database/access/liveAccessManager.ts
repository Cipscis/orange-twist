import {
	ChangeEntityType,
	ChangeType,
	type ChangeEntity,
	type QualifiedChangeEntity,
} from './types';

/**
 * Internal record of {@linkcode EventTarget}s for various observable objects.
 */
export const eventTargetLookup = {
	[ChangeEntityType.DAY]: new Map<number | null, EventTarget>(),
	[ChangeEntityType.TASK]: new Map<number | null, EventTarget>(),
	[ChangeEntityType.DAY_TASK]: new Map<number | null, EventTarget>(),
	[ChangeEntityType.TEMPLATE]: new Map<number | null, EventTarget>(),
	[ChangeEntityType.IMAGE]: new Map<number | null, EventTarget>(),
};

/**
 * Trigger an event tracking a type of change against a specified item, causing any listeners for that type of change against that item to fire.
 */
export function noticeChange<T extends ChangeEntityType>(
	eventType: ChangeType,
	{ type, id }: QualifiedChangeEntity<T>
): void {
	const allChangeTarget = eventTargetLookup[type].get(null);
	if (allChangeTarget) {
		allChangeTarget.dispatchEvent(new Event(eventType));
	}

	const changeTarget = eventTargetLookup[type].get(id);
	if (changeTarget) {
		changeTarget.dispatchEvent(new Event(eventType));
	}
}

/**
 * Trigger deletion, then addition of every sort of item, since an import means an entirely new set of data.
 */
export function noticeImport(): void {
	for (const type of Object.values(ChangeEntityType)) {
		for (const changeType of [ChangeType.DELETE, ChangeType.ADD]) {
			const allChangeTarget = eventTargetLookup[type].get(null);
			if (allChangeTarget) {
				allChangeTarget.dispatchEvent(new Event(changeType));
			}
		}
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
		new EventTarget(),
	);

	changeTarget.addEventListener(eventType, callback, options);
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
}
