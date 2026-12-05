import {
	describe,
	expect,
	test,
} from '@jest/globals';

import { groupAroundCurrent } from './groupAroundCurrent';

describe('groupAroundCurrent', () => {
	test('splits an array into three parts', () => {
		const arr = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

		const [prev, curr, future] = groupAroundCurrent(arr, 5);

		expect(prev).toEqual([0, 1]);
		expect(curr).toEqual([2, 3, 4, 5, 6, 7, 8]);
		expect(future).toEqual([9, 10]);
	});

	test.each([
		[0, [[0, 1, 2, 3, 4], [5], [6, 7, 8, 9, 10]]],
		[1, [[0, 1, 2, 3], [4, 5, 6], [7, 8, 9, 10]]],
		[5, [[], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], []]],
	])('allows the window size to be adjusted', (windowSize, result) => {
		expect(groupAroundCurrent([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5, { windowSize })).toEqual(result);
	});

	test.each([
		[
			[0, 1, 2, 3, 4],
			2,
			3,
			[[], [0, 1, 2, 3, 4], []],
		],
		[
			[0],
			0,
			3,
			[[], [0], []],
		],
		[
			[0, 1, 2],
			2,
			3,
			[[], [0, 1, 2], []],
		],
		[
			[0, 1, 2],
			0,
			3,
			[[], [0, 1, 2], []],
		],
		[
			[0, 1, 2, 3, 4, 5, 6],
			3,
			5,
			[[], [0, 1, 2, 3, 4, 5, 6], []],
		],
	])('handles window sizes larger than the array', (arr, currentIndex, windowSize, result) => {
		expect(groupAroundCurrent(arr, currentIndex, { windowSize })).toEqual(result);
	});
});
