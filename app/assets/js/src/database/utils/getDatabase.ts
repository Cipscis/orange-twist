import { AsyncAction, chunkProgressReporting } from 'utils/asyncAction';

import * as ui from 'ui';

import {
	fillDatabase,
	migrateToLatest,
	updatePersistedData,
} from '../migration';
import { dbName, dbVersion } from '../metadata';
import { getDatabaseVersion } from './getDatabaseVersion';

let dbPromise: Promise<IDBDatabase> | null = null;
/**
 * Get a handle to the database, opening it if it wasn't
 * already open.
 *
 * @param force By default, the same database open request is reused with each call. If this parameter is set to `true`, a new open request is created.
 */
export async function getDatabase(
	force = false
): Promise<IDBDatabase> {
	if (dbPromise && !force) {
		return dbPromise;
	}

	const {
		promise,
		resolve,
		reject,
	} = Promise.withResolvers<IDBDatabase>();
	dbPromise = promise;

	const existingDbVersion = await getDatabaseVersion();
	const noPriorDatabase = existingDbVersion === null;
	const dbNeedsUpdatedData = (
		// The database did not exist before, or...
		noPriorDatabase ||
		// The version we want to use now is newer than the old one
		existingDbVersion < dbVersion
	);
	const reportUpdateProgress = dbNeedsUpdatedData && !noPriorDatabase;

	const progressSegments = [0.5, 0.5];
	const updateDataAction = new AsyncAction(
		async ({ reportProgress }) => {
			const [reportFirstStepProgress] = chunkProgressReporting(
				reportProgress,
				progressSegments,
			);

			const updatedData = dbNeedsUpdatedData
				? await updatePersistedData(reportFirstStepProgress)
				: null;

			return updatedData;
		}
	);

	const alertId = 'updateDataAlert';
	if (reportUpdateProgress) {
		ui.progress({
			message: 'Updating data...',
			action: updateDataAction,
			hold: true,
			id: alertId,
		});
	}

	updateDataAction.start();
	const updatedData = await updateDataAction.finished;

	const request = indexedDB.open(dbName, dbVersion);

	request.addEventListener('upgradeneeded', (e) => {
		const db = request.result;

		migrateToLatest(e, db);
	});

	// Handle success
	request.addEventListener('success', async () => {
		const db = request.result;
		// Once the upgrade is complete, dump the updated data into the new database
		if (updatedData) {
			try {
				const fillDatabaseAction = new AsyncAction(
					({ reportProgress }) => {
						const [, reportSecondStepProgress] = chunkProgressReporting(
							reportProgress,
							progressSegments,
						);

						return fillDatabase(db, updatedData, reportSecondStepProgress);
					}
				);

				if (reportUpdateProgress) {
					ui.progress({
						message: 'Updating data...',
						action: fillDatabaseAction,
						defaultValue: progressSegments[0],
						id: alertId,
						autoClear: {
							successMessage: 'Updated data',
							failureMessage: 'Writing updated data to database failed',
						},
					});
				}

				fillDatabaseAction.start();
				await fillDatabaseAction.finished;
			} catch (e) {
				reject(e);
			}
		}
		resolve(db);
	});

	// Handle errors
	request.addEventListener('error', () => reject(request.error!));
	request.addEventListener('blocked', () => reject(new Error('Open database request was blocked')));

	return dbPromise;
}
