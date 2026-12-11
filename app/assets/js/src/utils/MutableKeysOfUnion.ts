import type { MutableKeys } from './MutableKeys';

/**
 * Constructs a union consisting of all possible mutable keys of all members of a given union.
 *
 * When using the `keyof` operator on a union type, it only provides keys accessible through all members of that union.
 *
 * @see {@link https://github.com/Microsoft/TypeScript/issues/12948 `keyof` union type should produce union of keys, not intersection of keys}
 *
 * This function makes use of {@link https://www.typescriptlang.org/docs/handbook/2/conditional-types.html#distributive-conditional-types the distributive property of TypeScript's conditional types}, in that they iterate over every member of a union, to grab all _possible_ keys from each member of a union type and combine them into one final union.
 *
 * @see {@link https://stackoverflow.com/a/49402091 all possible keys of an union type | StackOverflow answer}
 */
export type MutableKeysOfUnion<T> = T extends T
	? MutableKeys<T>
	: never;
