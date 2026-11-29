import { nextFrame } from 'utils/nextFrame';
import { chunkProgressReporting } from 'utils/asyncAction';

import { measureAsync } from 'dev/profiling';

import type { TaggedVersionedDatabaseData } from '../types';
import { getDatabase } from '../utils';
import { fillDatabase, updateData } from '../migration';

/**
 * Save a {@linkcode TaggedVersionedDatabaseData} to the database, overwriting any prior data.
 */
export async function saveBackupToDatabase(
	data: TaggedVersionedDatabaseData,
	reportProgress: (progress: number) => void,
): Promise<void> {
	reportProgress(0);
	await nextFrame();

	const [
		reportUpdateProgress,
		reportFillProgress,
	] = chunkProgressReporting(
		reportProgress,
		[0.5, 0.5],
	);

	const [updatedData, db] = await Promise.all([
		measureAsync('update data', () => updateData(data, reportUpdateProgress)),
		measureAsync('get database', () => getDatabase()),
	]);

	await measureAsync(
		'fill database',
		() => fillDatabase(db, updatedData, reportFillProgress),
	);
}
