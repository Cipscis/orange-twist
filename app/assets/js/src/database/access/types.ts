import type { EnumTypeOf } from 'utils/EnumTypeOf';
import type { MutableKeysOfUnion } from 'utils/MutableKeysOfUnion';

import type { DatabaseData } from '../types';
import { ObjectStoreName } from '../metadata';

export const ChangeEntityType = {
	DAY: ObjectStoreName.DAY,
	TASK: ObjectStoreName.TASK,
	DAY_TASK: ObjectStoreName.DAY_TASK,
	TEMPLATE: ObjectStoreName.TEMPLATE,
	IMAGE: ObjectStoreName.IMAGE,
} as const satisfies Record<string, ObjectStoreName>;
export type ChangeEntityType = EnumTypeOf<typeof ChangeEntityType>;

/**
 * A trimmed down representation of an item that can be observed for database changes.
 */
export interface QualifiedChangeEntity<T extends ChangeEntityType> {
	readonly type: T;
	readonly id: number;
}

/**
 * A trimmed down representation of a _type_ of item that can be observed for database changes.
 */
export interface UnqualifiedChangeEntity<T extends ChangeEntityType> {
	readonly type: T;
}

/**
 * A combination of {@linkcode QualifiedChangeEntity} and {@linkcode UnqualifiedChangeEntity}, representing either a specific item or a type of item that can be observed for database changes.
 */
export interface ChangeEntity<T extends ChangeEntityType> {
	readonly type: T;
	readonly id?: number;
}

/**
 * All possible keys for change entities in the database.
 */
type MutableDBKeys = MutableKeysOfUnion<DatabaseData[ChangeEntityType][number]>;

export const ChangeType = {
	ADD: 'add',
	CHANGE: 'change',
	DELETE: 'delete',
} as const;
export type ChangeType = EnumTypeOf<typeof ChangeType> | `${typeof ChangeType.CHANGE}/${MutableDBKeys}`;
