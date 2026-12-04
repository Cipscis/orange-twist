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
	if (typeof action.template.name !== 'undefined') {
		templateToSave.name = action.template.name;
	}
	if (typeof action.template.definition !== 'undefined') {
		templateToSave.definition = action.template.definition;
	}
	if (typeof action.template.sortIndex !== 'undefined') {
		templateToSave.sortIndex = action.template.sortIndex;
	}

	await updateTemplateInternal(transaction, templateToSave);

	transaction.addEventListener('complete', () => {
		noticeChange(ChangeType.CHANGE, {
			type: ChangeEntityType.TEMPLATE,
			id: action.id,
		});
	});
}
