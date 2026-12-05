import * as ui from 'ui';

import { getTaggedDbDump } from '../migration';
import { dbName, dbVersion } from '../metadata';
import { saveBackupToFile } from './saveBackupToFile';

const id = 'exporting';

/**
 * Construct a database backup and prompt the user to save it to a file.
 */
export async function exportBackup(): Promise<void> {
	ui.alert('Creating export file...', {
		id,
		duration: null,
		dismissible: false,
		loading: true,
	});

	const data = await getTaggedDbDump(dbName, dbVersion);
	ui.alert('Export file created', {
		id,
		duration: 2000,
	});
	saveBackupToFile(data);
}
