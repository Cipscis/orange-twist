import { assertAllUnionMembersHandled } from 'utils';

import type { DatabaseData, TaggedVersionedDatabaseData } from '../types';
import { currentSchemaVersion } from '../metadata';

import { createMinimalData } from './createMinimalData';
import { updateDataV1_0_0 } from './updateDataV1_0_0';

/**
 * Update versioned database data to match the current database schema.
 */
export async function updateData(
	data: TaggedVersionedDatabaseData | null,
	reportProgress?: (progress: number) => void,
): Promise<DatabaseData> {
	if (data === null) {
		const updatedData = createMinimalData();
		return updatedData;
	} else if (data.schemaVersion === '1.0.0') {
		// Update to v2.0.0
		const updatedData = await updateDataV1_0_0(data.data, reportProgress);
		return updatedData;
	} else if (data.schemaVersion === currentSchemaVersion) {
		return data.data;
	} else {
		assertAllUnionMembersHandled(data);
	}
}
