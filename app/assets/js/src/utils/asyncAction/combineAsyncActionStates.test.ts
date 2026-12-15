import {
	describe,
	expect,
	test,
} from '@jest/globals';

import type { AsyncActionState } from './AsyncActionState';
import { AsyncActionStateType } from './AsyncActionStateType';

import { combineAsyncActionStates } from './combineAsyncActionStates';

describe('combineAsyncActionStates', () => {
	test.each([
		{
			stateA: {
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			stateB: {
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			result: {
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
		},
		{
			stateA: {
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			stateB: {
				type: AsyncActionStateType.ERROR,
				error: new Error('Test error'),
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			result: {
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
		},
		{
			stateA: {
				type: AsyncActionStateType.SUCCESS,
				data: 'test',
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			stateB: {
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			result: {
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
		},
	])('if either input is in the initial state, so is the output', ({
		stateA,
		stateB,
		result,
	}) => {
		expect(combineAsyncActionStates(stateA, stateB)).toEqual(result);
	});

	test.each([
		{
			stateA: {
				type: AsyncActionStateType.ERROR,
				error: new Error('Error A'),
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			stateB: {
				type: AsyncActionStateType.ERROR,
				error: new Error('Error B'),
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			result: {
				type: AsyncActionStateType.ERROR,
				error: new Error('Error A'),
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
		},
		{
			stateA: {
				type: AsyncActionStateType.ERROR,
				error: new Error('Error A'),
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			stateB: {
				type: AsyncActionStateType.SUCCESS,
				data: 'test',
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			result: {
				type: AsyncActionStateType.ERROR,
				error: new Error('Error A'),
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
		},
	])('inherits errors from its inputs', ({
		stateA,
		stateB,
		result,
	}) => {
		expect(combineAsyncActionStates(stateA, stateB)).toEqual(result);
	});

	test.each([
		{
			stateA: {
				type: AsyncActionStateType.SUCCESS,
				data: 'A',
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			stateB: {
				type: AsyncActionStateType.SUCCESS,
				data: 'B',
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			result: {
				type: AsyncActionStateType.SUCCESS,
				data: ['A', 'B'],
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
		},
	])('provides data as a tuple in the success state', ({
		stateA,
		stateB,
		result,
	}) => {
		expect(combineAsyncActionStates(stateA, stateB)).toEqual(result);
	});

	test.each([
		{
			stateA: {
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			stateB: {
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			result: {
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: null,
			} satisfies AsyncActionState<unknown>,
		},
		{
			stateA: {
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			stateB: {
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			result: {
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: null,
			} satisfies AsyncActionState<unknown>,
		},
		{
			stateA: {
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			stateB: {
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: null,
			} satisfies AsyncActionState<unknown>,
			result: {
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: null,
			} satisfies AsyncActionState<unknown>,
		},
	])('inherits loading state', ({
		stateA,
		stateB,
		result,
	}) => {
		expect(combineAsyncActionStates(stateA, stateB)).toEqual(result);
	});

	test.each([
		{
			stateA: {
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: 0.5,
			} satisfies AsyncActionState<unknown>,
			stateB: {
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: 0.8,
			} satisfies AsyncActionState<unknown>,
			result: {
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: null,
			} satisfies AsyncActionState<unknown>,
		},
	])('sets progress to null', ({
		stateA,
		stateB,
		result,
	}) => {
		expect(combineAsyncActionStates(stateA, stateB)).toEqual(result);
	});
});
