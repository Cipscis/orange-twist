import * as z from 'zod/mini';

import { isZodSchemaType } from 'utils/isZodSchemaType';

import { ChangeEntityType, ChangeType } from './types';
import { noticeChange, noticeImport } from './liveAccessManager';

const syncMessageSchema = z.union([
	z.literal('import'),
	z.tuple([
		z.enum(Object.values(ChangeType)),
		z.object({
			type: z.readonly(
				z.enum(Object.values(ChangeEntityType))
			),
			id: z.readonly(z.number()),
		}),
	]),
]);
type SyncMessage = z.infer<typeof syncMessageSchema>;
const isSyncMessage = isZodSchemaType(syncMessageSchema);

const syncChannel = new BroadcastChannel('orange-twist');

syncChannel.addEventListener('message', ({ data: message }) => {
	if (!isSyncMessage(message)) {
		return;
	}

	handleSyncMessage(message);
});

/**
 * Notice the appropriate changes without syncing, when a {@linkcode SyncMessage} is received.
 */
function handleSyncMessage(message: SyncMessage): void {
	if (message === 'import') {
		noticeImport({ sync: false });
		return;
	}

	noticeChange(...message, { sync: false });
}

/**
 * Synchronise a change across all contexts, for example other tabs.
 */
export function syncChange(message: SyncMessage): void {
	syncChannel.postMessage(message);
}
