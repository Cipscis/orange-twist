import { getCurrentDate } from 'utils';

import type { Day } from '../../types';
import { ObjectStoreName } from '../../metadata';
import { getDayByDateInternal } from '../../internal';

import { SaveType } from '../SaveAction';
import { addDay } from '../save';
import { getTransactionController } from '../TransactionController';

/**
 * Loads the current day. If it doesn't already exist, it will be created.
 */
export async function loadCurrentDay(): Promise<Day> {
	const currentDate = getCurrentDate();
	const transaction = await getTransactionController().requestTransaction([ObjectStoreName.DAY], 'readwrite');

	let currentDay = await getDayByDateInternal(transaction, currentDate);

	// If today already exists, provide it right away
	if (currentDay) {
		return currentDay;
	}

	// Otherwise, create today then retrieve it again
	// Calling `save` directly avoids displaying a "Saved" alert
	await addDay({
		type: SaveType.DAY_ADD,
		day: {
			...currentDate,
			note: '',
		},
	}, transaction);

	currentDay = await getDayByDateInternal(transaction, currentDate);

	if (!currentDay) {
		throw new Error('Something went wrong with creating the current day');
	}

	return currentDay;
}
