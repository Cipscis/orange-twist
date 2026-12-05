import { chunkProgressReporting } from 'utils/asyncAction';

import { measureAsync } from 'dev/profiling';

import type { TaggedVersionedDatabaseData } from '../types';
import { getDatabase } from '../utils';
import { currentSchemaVersion } from '../metadata';
import { fillDatabase, updateData } from '../migration';

/**
 * Save a {@linkcode TaggedVersionedDatabaseData} to the database, overwriting any prior data.
 */
export async function saveBackupToDatabase(
	data: TaggedVersionedDatabaseData,
	reportProgress: (progress: number) => void,
): Promise<void> {
	const updateSegment = data.schemaVersion === currentSchemaVersion ? 0 : 0.5;

	const [
		reportUpdateProgress,
		reportFillProgress,
	] = chunkProgressReporting(
		reportProgress,
		[updateSegment, 1 - updateSegment],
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
