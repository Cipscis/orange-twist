import { addTemplateInternal } from '../../internal';

import { ChangeEntityType, ChangeType } from '../types';
import type { SaveAction, SaveType } from '../SaveAction';
import { noticeChange } from '../liveAccessManager';

/**
 * Add a single template.
 */
export async function addTemplate(
	action: Extract<
		SaveAction, { type: typeof SaveType.TEMPLATE_ADD; }
	>,
	transaction: IDBTransaction,
): Promise<void> {
	const id = await addTemplateInternal(transaction, action.template);

	transaction.addEventListener('complete', () => {
		noticeChange(ChangeType.ADD, {
			type: ChangeEntityType.TEMPLATE,
			id,
		});
	});
}
