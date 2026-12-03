import { removeTemplateInternal } from '../../internal';

import { ChangeEntityType, ChangeType } from '../types';
import type { SaveAction, SaveType } from '../SaveAction';
import { noticeChange } from '../liveAccessManager';

/**
 * Delete a single template.
 */
export async function deleteTemplate(
	action: Extract<
		SaveAction, { type: typeof SaveType.TEMPLATE_DELETE; }
	>,
	transaction: IDBTransaction,
): Promise<void> {
	await removeTemplateInternal(transaction, action.id);

	transaction.addEventListener('complete', () => {
		noticeChange(ChangeType.DELETE, {
			type: ChangeEntityType.TEMPLATE,
			id: action.id,
		});
	});
}
