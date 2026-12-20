import type { DefaultsFor } from './DefaultsFor';
import { removeDiacritics } from './removeDiacritics';

export interface StrMatchOptions {
	/**
	 * Whether or not the match should ignore case differences, e.g. if "a" should match "A" or not.
	 * @default false
	 */
	ignoreCase?: boolean;

	/**
	 * Whether or not the match should ignore diacritics, e.g. if "a" should match "ā" or not.
	 * @default false
	 */
	ignoreDiacritics?: boolean;

	/**
	 * Whether or not to allow partial matches, e.g. if "te" should match "test" or not.
	 * @default true
	 */
	allowPartial?: boolean;
}

const defaultOptions: DefaultsFor<StrMatchOptions> = {
	ignoreCase: false,
	ignoreDiacritics: false,
	allowPartial: true,
};

/**
 * Check how a reference string compares to a specified query string.
 *
 * @example
 * ```typescript
 * strMatch('this is a test', 'test');
 * // true
 *
 * strMatch('this is a Test', 'test');
 * // false
 *
 * strMatch('this is a Test', 'test', { ignoreCase: true });
 * // true
 *
 * strMatch('test', 'Test', { allowPartial: false, ignoreCase: true });
 * // true
 */
export function strMatch(
	referenceString: string,
	queryString: string,
	options?: StrMatchOptions,
): boolean {
	const fullOptions = {
		...defaultOptions,
		...options,
	};

	if (fullOptions.allowPartial) {
		return partialStrMatch(
			referenceString,
			queryString,
			fullOptions,
		);
	}

	return fullStrMatch(
		referenceString,
		queryString,
		fullOptions,
	);
}

/**
 * Check if a query string matches part of a containing string.
 */
function partialStrMatch(
	containingString: string,
	queryString: string,
	options: Required<StrMatchOptions>,
): boolean {
	const [container, query] = applyStrMatchOptions(
		containingString,
		queryString,
		options,
	);

	return container.includes(query);
}

/**
 * Check if a query string matches exactly a full reference string.
 */
function fullStrMatch(
	referenceString: string,
	queryString: string,
	options: Required<StrMatchOptions>,
): boolean {
	const localeCompareOptions: Intl.CollatorOptions = {
		usage: 'search',
		sensitivity: getSensitivity(options),
	};

	return referenceString.localeCompare(
		queryString,
		'en',
		localeCompareOptions,
	) === 0;
}

/**
 * Convert a {@linkcode StrMatchOptions} into a `sensitivity` value for use with {@linkcode Intl.CollatorOptions}.
 */
function getSensitivity(
	options: Required<StrMatchOptions>
): Required<Intl.CollatorOptions>['sensitivity'] {
	const {
		ignoreCase,
		ignoreDiacritics,
	} = options;

	if (ignoreCase) {
		if (ignoreDiacritics) {
			return 'base';
		} else {
			return 'accent';
		}
	} else {
		if (ignoreDiacritics) {
			return 'case';
		} else {
			return 'variant';
		}
	}
}

/**
 * Transform a `containingString` and `queryString` according to a provided set of {@linkcode StrMatchOptions}, to allow for a `String.prototype.includes` comparison.
 *
 * If `ignoreCase` is true then both strings are converted to lowercase.
 *
 * If `ignoreDiacritics` is true then diacritics are removed from both strings.
 */
function applyStrMatchOptions(
	containingString: string,
	queryString: string,
	options: Required<StrMatchOptions>,
): [
	modifiedContainingString: string,
	modifiedQueryString: string
] {
	const {
		ignoreCase,
		ignoreDiacritics,
	} = options;

	let container = containingString;
	let query = queryString;

	if (ignoreCase) {
		container = container.toLocaleLowerCase();
		query = query.toLocaleLowerCase();
	}

	if (ignoreDiacritics) {
		container = removeDiacritics(container);
		query = removeDiacritics(query);
	}

	return [container, query];
}
