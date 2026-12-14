import type { Status } from '../../types';
import { ObjectStoreName } from '../../metadata';

import { DBCache } from './DBCache';

export const dayCache = new DBCache({
	objectStore: ObjectStoreName.DAY,
});

export const statusCache = new Map<number, Promise<Status | null>>();

