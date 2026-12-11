import { updateTemplateInternal } from '../../internal';

import { ChangeEntityType, ChangeType } from '../types';
import type { SaveAction, SaveType } from '../SaveAction';
import { noticeChange } from '../liveAccessManager';

/**
 * Save a single template.
 */
export async function saveTemplate(
	action: Extract<
		SaveAction, { type: typeof SaveType.TEMPLATE; }
	>,
	transaction: IDBTransaction,
): Promise<void> {
	// Protect against extraneous and undefined properties
	const templateToSave: Parameters<typeof updateTemplateInternal>[1] = {
		id: action.id,
	};

	const derivedEvents: ChangeType[] = [];
	if (typeof action.template.name !== 'undefined') {
		templateToSave.name = action.template.name;
		derivedEvents.push(`${ChangeType.CHANGE}/name`);
	}
	if (typeof action.template.definition !== 'undefined') {
		templateToSave.definition = action.template.definition;
		derivedEvents.push(`${ChangeType.CHANGE}/definition`);
	}
	if (typeof action.template.sortIndex !== 'undefined') {
		templateToSave.sortIndex = action.template.sortIndex;
		derivedEvents.push(`${ChangeType.CHANGE}/sortIndex`);
	}
	const eventName = derivedEvents.length === 1 ? derivedEvents[0] : ChangeType.CHANGE;

	await updateTemplateInternal(transaction, templateToSave);

	transaction.addEventListener('complete', () => {
		noticeChange(eventName, {
			type: ChangeEntityType.TEMPLATE,
			id: action.id,
		});
	});
}
