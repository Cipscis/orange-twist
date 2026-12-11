import { updateDayInternal } from '../../internal';

import { ChangeEntityType, ChangeType } from '../types';
import type { SaveAction, SaveType } from '../SaveAction';
import { noticeChange } from '../liveAccessManager';

/**
 * Save a single day.
 */
export async function saveDay(
	action: Extract<
		SaveAction, { type: typeof SaveType.DAY; }
	>,
	transaction: IDBTransaction,
): Promise<void> {
	// Protect against extraneous and undefined properties
	const dayToSave: Parameters<typeof updateDayInternal>[1] = {
		id: action.id,
	};

	const derivedEvents: ChangeType[] = [];
	if (typeof action.day.note !== 'undefined') {
		dayToSave.note = action.day.note;
		derivedEvents.push(`${ChangeType.CHANGE}/note`);
	}
	const eventName = derivedEvents.length === 1 ? derivedEvents[0] : ChangeType.CHANGE;

	await updateDayInternal(transaction, dayToSave);

	transaction.addEventListener('complete', () => {
		noticeChange(eventName, { type: ChangeEntityType.DAY, id: action.id });
	});
}
