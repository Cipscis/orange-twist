import type { DatabaseData } from '../types';
import { getDatabaseVersion } from '../utils';
import { dbName, dbVersion } from '../metadata';

import { getTaggedLsDump } from './getTaggedLsDump';
import { getTaggedDbDump } from './getTaggedDbDump';
import { updateData } from './updateData';

/**
 * Retrieve any persisted data and update it to a {@linkcode DatabaseData} object.
 */
export async function updatePersistedData(
	reportProgress?: (progress: number) => void,
): Promise<DatabaseData> {
	// If the database needs to update, dump a copy of its data into memory and update it
	const updatedData: DatabaseData = await (async () => {
		const existingDbVersion = await getDatabaseVersion();

		const oldDataDump = existingDbVersion === null
			? getTaggedLsDump()
			: await getTaggedDbDump(dbName, existingDbVersion);

		const updatedData = await updateData(oldDataDump, reportProgress);

		return updatedData!;
	})();

	return updatedData;
}
