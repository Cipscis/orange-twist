import * as ui from 'ui';

import type { Day } from '../../types';

import { ObjectStoreName } from '../../metadata';
import { getAllDaysInternal } from '../../internal';

import { getTransactionController } from '../TransactionController';

/**
 * Loads data from all days, sorted chronologically.
 *
 * Renders an alert to the UI if loading fails.
 */
export async function loadAllDays(): Promise<Day[]> {
	const transaction = await getTransactionController().requestTransaction([ObjectStoreName.DAY], 'readonly');

	try {
		const days = await getAllDaysInternal(transaction);

		return days;
	} catch (error) {
		ui.alert('Failed to load day information', {
			duration: null,
			dismissible: true,
		});
		throw error;
	}
}
