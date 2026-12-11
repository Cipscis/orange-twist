import type { ImmutableKeys } from './ImmutableKeys';

/**
 * Extract the non-readonly keys of a type.
 */
export type MutableKeys<T> = Exclude<keyof T, ImmutableKeys<T>>;
