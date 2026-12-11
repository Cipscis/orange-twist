/**
 * Finding readonly keys requires checking if two types are considered _identical_ by TypeScript, rather than just assignable. This approach takes advantage of how TypeScript handles conditional types to check if two types are considered _identical_.
 *
 * By default, this resolves to the input type if it is identical, otherwise `never`. Tweak the outcome by setting `T` or `F`.
 *
 * @see {@link https://github.com/Microsoft/TypeScript/issues/27024#issuecomment-421529650 Matt McCutcheon's comment || [Feature request]type level equal operator}
 */
type Identical<X, Y, T = X, F = never> =
	(<T>() => T extends X ? 1 : 2) extends
	(<T>() => T extends Y ? 1 : 2) ? T : F;

/**
 * Extract the readonly keys of a type.
 */
export type ImmutableKeys<T> = {
	// For each key, if it's identical to a readonly one, set its type to its name
	[K in keyof T]-?: Identical<
		Pick<T, K>,
		Readonly<Pick<T, K>>,
		K
	>;
	// Once we're done, immediately index into this mapped type to retrieve the readonly property names
}[keyof T];
