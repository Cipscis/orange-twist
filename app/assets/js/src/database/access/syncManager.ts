import * as z from 'zod/mini';

import { isZodSchemaType } from 'utils/isZodSchemaType';

import { ChangeEntityType, ChangeType } from './types';
import { noticeChange, noticeImport } from './liveAccessManager';

const syncMessageSchema = z.union([
	z.literal('import'),
	z.tuple([
		z.union([
			z.enum(Object.values(ChangeType)),
			z.string(),
		]),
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

	const [type, entity] = message;

	noticeChange(
		// This type assertion may not be safe, but noticing a change of an invalid type causes no harm
		type as ChangeType,
		entity,
		{ sync: false },
	);
}

/**
 * Synchronise a change across all contexts, for example other tabs.
 */
export function syncChange(message: SyncMessage): void {
	syncChannel.postMessage(message);
}
