import { ObjectStoreName } from '../../metadata';

import { DBCache } from './DBCache';

export const dayCache = new DBCache({
	objectStore: ObjectStoreName.DAY,
});
export const statusCache = new DBCache({
	objectStore: ObjectStoreName.STATUS,
});
