import * as z from 'zod/mini';

import { isZodSchemaType } from 'utils';

import { ChangeEntityType, ChangeType } from './types';
import { noticeChange, noticeImport } from './liveAccessManager';

const changeTypeSchema = z.enum(Object.values(ChangeType));
const changeEntityTypeSchema = z.enum(Object.values(ChangeEntityType));
const qualifiedChangeEntitySchema = z.object({
	type: z.readonly(changeEntityTypeSchema),
	id: z.readonly(z.number()),
});
const changeMessageSchema = z.tuple([
	changeTypeSchema,
	qualifiedChangeEntitySchema,
]);

const syncMessageSchema = z.union([
	changeMessageSchema,
	z.literal('import'),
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
