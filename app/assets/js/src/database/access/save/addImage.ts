import { addImageInternal } from '../../internal';

import { ChangeEntityType, ChangeType } from '../types';
import type { SaveAction, SaveType } from '../SaveAction';
import { noticeChange } from '../liveAccessManager';

/**
 * Add a single image.
 */
export async function addImage(
	action: Extract<
		SaveAction, { type: typeof SaveType.IMAGE_ADD; }
	>,
	hash: string,
	transaction: IDBTransaction,
): Promise<void> {
	const imageToSave = {
		...action.image,
		hash,
	};
	const id = await addImageInternal(transaction, imageToSave);

	transaction.addEventListener('complete', () => {
		noticeChange(ChangeType.ADD, {
			type: ChangeEntityType.IMAGE,
			id,
		});
	});
}
