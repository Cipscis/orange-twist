import type { ExpandType } from 'utils/ExpandType';

import type { ObjectStoreName } from '../metadata';

import type { DatabaseDataV2_0_0 } from './VersionedDatabaseData';

export type DatabaseData = DatabaseDataV2_0_0;

export type Day = ExpandType<DatabaseData[typeof ObjectStoreName.DAY][number]>;
export type Task = ExpandType<DatabaseData[typeof ObjectStoreName.TASK][number]>;
export type DayTask = ExpandType<DatabaseData[typeof ObjectStoreName.DAY_TASK][number]>;
export type Status = ExpandType<DatabaseData[typeof ObjectStoreName.STATUS][number]>;
export type Template = ExpandType<DatabaseData[typeof ObjectStoreName.TEMPLATE][number]>;
export type Image = ExpandType<DatabaseData[typeof ObjectStoreName.IMAGE][number]>;
