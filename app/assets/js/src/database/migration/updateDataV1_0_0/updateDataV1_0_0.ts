import {
	copyBlob,
	getTemplateAlias,
} from 'utils';
import { nextFrame } from 'utils/nextFrame';

import { measureAsync, measureSync } from 'dev/profiling';

import {
	type VersionedDatabaseData,
	type VersionedDatabaseDataByVersion,
	LegacyStatusName,
} from '../../types';
import { getDayNameParts } from '../../utils';

import { defaultStatuses } from '../defaultStatuses';

import { decodeDayTaskKey } from './decodeDayTaskKey';
import { addMissingDayTasks } from './addMissingDayTasks';

/**
 * Update a {@linkcode VersionedDatabaseData} from schema version `1.0.0` to schema version `2.0.0`.
 */
export async function updateDataV1_0_0(
	data: VersionedDatabaseDataByVersion<'1.0.0'>,
	reportProgress?: (progress: number) => void,
): Promise<VersionedDatabaseDataByVersion<'2.0.0'>> {
	const reportAddMissingDayTasksProgress = (progress: number) => {
		reportProgress?.(progress / 2);
	};

	const reportCollectDayTaskDataProgress = (progress: number) => {
		const baseProgress = 0.5;
		const newProgress = progress / 2;
		reportProgress?.(baseProgress + newProgress);
	};

	const dataWithMissingDayTasks = await measureAsync(
		'add missing day tasks',
		() => addMissingDayTasks(data, reportAddMissingDayTasksProgress),
	);
	const day = measureSync(
		'collect day data',
		() => collectDayData(dataWithMissingDayTasks),
	);
	const status = defaultStatuses;
	const task = measureSync(
		'collect task data',
		() => collectTaskData(dataWithMissingDayTasks),
	);
	const day_task = await measureAsync(
		'collect day task data',
		() => collectDayTaskData(
			dataWithMissingDayTasks,
			day,
			status,
			reportCollectDayTaskDataProgress,
		),
	);
	const template = measureSync(
		'collect template data',
		() => collectTemplateData(dataWithMissingDayTasks),
	);
	const image = await measureAsync(
		'collect image data',
		() => collectImageData(dataWithMissingDayTasks),
	);

	const updatedData: VersionedDatabaseDataByVersion<'2.0.0'> = {
		day,
		task,
		day_task,
		status,
		template,
		image,
	};

	return updatedData;
}

/**
 * Collect day data suitable for schema version `2.0.0` from schema version `1.0.0` data.
 *
 * Days in the legacy data are sorted chronologically before being assigned IDs.
 */
function collectDayData(
	legacyData: Readonly<VersionedDatabaseDataByVersion<'1.0.0'>>
): VersionedDatabaseDataByVersion<'2.0.0'>['day'] {
	return (legacyData.data.days ?? [])
		.toSorted(
			([dayNameA], [dayNameB]) => dayNameA.localeCompare(dayNameB)
		)
		.map(([dayName, legacyDay], id) => {
			const [year, month, day] = getDayNameParts(dayName);

			return {
				id: id + 1, // IndexedDB IDs start from 1, so increment here to match,
				note: legacyDay.note,
				year,
				month,
				day,
			};
		});
}

/**
 * Collect task data suitable for schema version `2.0.0` from schema version `1.0.0` data and already collected status data for schema version `2.0.0`.
 */
function collectTaskData(
	legacyData: Readonly<VersionedDatabaseDataByVersion<'1.0.0'>>,
): VersionedDatabaseDataByVersion<'2.0.0'>['task'] {
	return (legacyData.data.tasks ?? []).map(([id, taskInfo]) => ({
		id,
		name: taskInfo.name,
		note: ('note' in taskInfo) ? taskInfo.note : '',
		sortIndex: ('sortIndex' in taskInfo) ? taskInfo.sortIndex : null,
	}));
}

/**
 * Collect day task data suitable for schema version `2.0.0` from schema version `1.0.0` data and already collected day and status data for schema version `2.0.0`.
 *
 * May insert new day information if day tasks are found for days that don't exist in dayData.
 */
async function collectDayTaskData(
	legacyData: Readonly<VersionedDatabaseDataByVersion<'1.0.0'>>,
	dayData: VersionedDatabaseDataByVersion<'2.0.0'>['day'],
	statusData: Readonly<VersionedDatabaseDataByVersion<'2.0.0'>['status']>,
	reportProgress?: (progress: number) => void,
): Promise<VersionedDatabaseDataByVersion<'2.0.0'>['day_task']> {
	const dayTasks = legacyData.data['day-tasks'];
	if (dayTasks.length === 0) {
		return [];
	}

	const dayTaskData: VersionedDatabaseDataByVersion<'2.0.0'>['day_task'] = [];

	let progress = 0;

	let lastFrameUpdate = performance.now();
	const targetFrameRate = 60;
	const targetDt = 1_000 / targetFrameRate;

	let lastIterationUpdate = 0;
	const maxUpdates = 100;
	const minIterationsToUpdate = legacyData.data.tasks.length / maxUpdates;

	for (const [index, [dayTaskKey, dayTaskInfo]] of dayTasks.entries()) {
		if (reportProgress) {
			const now = performance.now();
			const dt = now - lastFrameUpdate;
			const dIteration = index - lastIterationUpdate;
			if (
				dt > (targetDt) &&
				dIteration > minIterationsToUpdate
			) {
				progress = index / dayTasks.length;
				reportProgress(progress);
				await nextFrame();
				lastFrameUpdate = performance.now();
				lastIterationUpdate = index;
			}
		}

		const { dayName, taskId } = decodeDayTaskKey(dayTaskKey);

		const dayId = (() => {
			const dayId = getDayIdByName(dayName, dayData);
			// If a day already exists, reuse its ID.
			if (typeof dayId === 'number') {
				return dayId;
			}

			// Otherwise, construct a new day and insert it, then use that ID
			const nextId = Math.max(...Object.values(dayData).map(({ id }) => id));
			const [year, month, dayNumber] = getDayNameParts(dayName);
			dayData[nextId] = {
				id: nextId,
				year,
				month,
				day: dayNumber,
				note: '',
			};
			return nextId;
		})();

		// Construct the day task's sortIndex based on its position in the day's array of tasks
		const sortIndex = (() => {
			const legacyDayInfo = (legacyData.data.days ?? []).find(([name]) => name === dayName)?.[1];
			if (!legacyDayInfo) {
				return null;
			}

			const dayTaskIndex = legacyDayInfo.tasks.indexOf(taskId);
			if (dayTaskIndex === -1) {
				return null;
			}

			return dayTaskIndex;
		})();

		// IndexedDB IDs start from 1, so increment here to match
		const id = index + 1;
		dayTaskData[id] = {
			id,
			day: dayId,
			task: taskId,
			note: dayTaskInfo.note,
			status: getStatusIdByName(dayTaskInfo.status, statusData),
			summary: ('summary' in dayTaskInfo) ? dayTaskInfo.summary : '',
			sortIndex,
		};
	}

	return dayTaskData;
}

/**
 * Collect template data suitable for schema version `2.0.0` from schema version `1.0.0` data.
 */
function collectTemplateData(
	legacyData: Readonly<VersionedDatabaseDataByVersion<'1.0.0'>>
): VersionedDatabaseDataByVersion<'2.0.0'>['template'] {
	if (!legacyData.data.templates) {
		return [];
	}

	return legacyData.data.templates.map(([id, templateInfo]) => ({
		id,
		name: templateInfo.name,
		alias: getTemplateAlias(templateInfo.name),
		definition: templateInfo.template,
		sortIndex: templateInfo.sortIndex,
	}));
}

/**
 * Collect image data suiable for schema version `2.0.0` from schema version `1.0.0` data.
 *
 * @throws {Error} if an unsafe URL string is encountered. Only `data:` protocol URLs are permitted.
 */
async function collectImageData(
	legacyData: Readonly<VersionedDatabaseDataByVersion<'1.0.0'>>
): Promise<VersionedDatabaseDataByVersion<'2.0.0'>['image']> {
	const images: VersionedDatabaseDataByVersion<'2.0.0'>['image'] = {};

	if (!legacyData.images) {
		return images;
	}

	await Promise.all(
		Object.entries(legacyData.images).map(async ([hash, data], index) => {
			const file = await (async () => {
				if (data instanceof Blob) {
					return await copyBlob(data);
				}

				const url = new URL(data);
				if (url.protocol !== 'data:') {
					throw new Error('Error during data update: Unsafe URL encountered');
				}

				const imageResponse = await fetch(url);
				const imageBlob = await imageResponse.blob();

				return imageBlob;
			})();

			const id = index + 1; // Convert from 0-based to 1-based index
			images[id] = {
				id,
				hash,
				file,
			};
		})
	);

	return images;
}

/**
 * Within schema version `2.0.0` day data, look up the ID of a day based on its legacy day name.
 *
 * If no day is found, returns `null`.
 */
function getDayIdByName(
	dayName: string,
	dayData: Readonly<VersionedDatabaseDataByVersion<'2.0.0'>['day']>,
): number | null {
	const [yearToMatch, monthToMatch, dayToMatch] = getDayNameParts(dayName);

	const matchingDay = Object.values(dayData)
		.find(({ year, month, day }) => {
			return year === yearToMatch &&
			month === monthToMatch &&
			day === dayToMatch;
		});

	return matchingDay?.id ?? null;
}

/**
 * Within schema version `2.0.0` status data, look up the ID of a status based on its legacy name.
 *
 * If no status is found, returns the ID of the first status by default (`1`).
 */
function getStatusIdByName(
	statusName: LegacyStatusName,
	statusData: Readonly<VersionedDatabaseDataByVersion<'2.0.0'>['status']>,
): number {
	switch (statusName) {
		case LegacyStatusName.TODO:
			return 1;
		case LegacyStatusName.IN_PROGRESS:
			return 2;
		case LegacyStatusName.COMPLETED:
			return 3;
		case LegacyStatusName.INVESTIGATING:
			return 4;
		case LegacyStatusName.IN_REVIEW:
			return 5;
		case LegacyStatusName.READY_TO_TEST:
			return 6;
		case LegacyStatusName.PAUSED:
			return 7;
		case LegacyStatusName.APPROVED_TO_DEPLOY:
			return 8;
		case LegacyStatusName.WILL_NOT_DO:
			return 9;
		default:
			return 1;
	}
}
