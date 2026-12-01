import {
	describe,
	expect,
	jest,
	test,
} from '@jest/globals';

import { AsyncActionStateType } from './AsyncActionStateType';
import type { AsyncActionState } from './AsyncActionState';

import { AsyncAction, type AsyncActionProgressOptions } from './AsyncAction';

describe('AsyncAction', () => {
	describe('updates its internal state', () => {
		test('to an initial data state on creation', () => {
			const getData = () => Promise.resolve(true);

			const action = new AsyncAction(getData);

			expect(action.state).toEqual({
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);
		});

		test('to a success state when the operation succeeds', async () => {
			const { promise, resolve } = Promise.withResolvers();

			const getData = jest.fn(() => {
				resolve(true);
				return Promise.resolve(true);
			});

			const action = new AsyncAction(getData);

			expect(getData).not.toHaveBeenCalled();
			action.start();
			expect(getData).toHaveBeenCalledTimes(1);

			expect(action.state).toEqual({
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: null,
			} satisfies AsyncActionState<boolean>);

			// Use Promise.race to mirror internal use (involves two microtask queues to resolve)
			await Promise.race([promise]);

			expect(action.state).toEqual({
				type: AsyncActionStateType.SUCCESS,
				data: true,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);
		});

		test('to an error state when the operation throws an error', async () => {
			const { promise, resolve } = Promise.withResolvers();

			const action = new AsyncAction(() => {
				resolve(true);
				return Promise.reject(new Error('Test rejection'));
			});

			const error = jest.fn();

			action.addEventListener('error', error);

			action.start();

			await Promise.race([promise]);
			expect(action.state).toEqual({
				type: AsyncActionStateType.ERROR,
				error: new Error('Test rejection'),
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);
		});

		test('to its prior state when the operation is aborted', async () => {
			const { promise, resolve } = Promise.withResolvers<void>();

			const action = new AsyncAction(function getData() {
				resolve();
				return Promise.resolve(true);
			});

			const controller = new AbortController();
			const { signal } = controller;

			action.start({ signal });

			expect(action.state).toEqual({
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: null,
			} satisfies AsyncActionState<boolean>);

			controller.abort();

			expect(action.state).toEqual({
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);

			// Use Promise.race to mirror internal use (involves two microtask queues to resolve)
			await Promise.race([promise]);

			// State shouldn't have updated after aborting
			expect(action.state).toEqual({
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);
		});

		test('to report progress while in progress', async () => {
			const { promise: loadPromise, resolve: loadResolve } = Promise.withResolvers();
			const { promise: progressAPromise, resolve: progressAResolve } = Promise.withResolvers<void>();
			const { promise: progressBPromise, resolve: progressBResolve } = Promise.withResolvers<void>();

			let reportProgress: (options: number | AsyncActionProgressOptions) => void;

			const action = new AsyncAction((options) => {
				reportProgress = options.reportProgress;

				// Use all three ways of calculating progress
				reportProgress(0);
				setTimeout(() => {
					reportProgress({ loaded: 0.1 });
					progressAResolve();
				}, 20);
				setTimeout(() => {
					reportProgress({ loaded: 50, total: 100 });
					progressBResolve();
				}, 40);
				setTimeout(() => loadResolve(true), 100);
				return loadPromise;
			});

			action.start();

			expect(action.state).toEqual({
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: 0,
			} satisfies AsyncActionState<boolean>);

			await progressAPromise;

			expect(action.state).toEqual({
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: 0.1,
			} satisfies AsyncActionState<boolean>);

			await progressBPromise;

			expect(action.state).toEqual({
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: 0.5,
			} satisfies AsyncActionState<boolean>);

			// Use Promise.race to mirror internal use (involves two microtask queues to resolve)
			await Promise.race([loadPromise]);

			expect(action.state).toEqual({
				type: AsyncActionStateType.SUCCESS,
				data: true,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);

			// Reporting progress while nothing is in progress does nothing
			reportProgress!(1);

			expect(action.state).toEqual({
				type: AsyncActionStateType.SUCCESS,
				data: true,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);
		});
	});

	describe('aborts in-flight actions', () => {
		test('when the AbortSignal passed to start is aborted', () => {
			const abort = jest.fn();

			const action = new AsyncAction(
				function getData() {
					return Promise.resolve(true);
				},
			);
			action.addEventListener('abort', abort);

			const controller = new AbortController();
			const { signal } = controller;

			action.start({ signal });

			expect(abort).not.toHaveBeenCalled();
			controller.abort();
			expect(abort).toHaveBeenCalledTimes(1);

			expect(action.state).toEqual({
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);
		});

		test('when the abort() method is called', () => {
			const abort = jest.fn();

			const action = new AsyncAction(
				function getData() {
					return Promise.resolve(true);
				},
			);
			action.addEventListener('abort', abort);

			action.start();

			expect(abort).not.toHaveBeenCalled();
			action.abort();
			expect(abort).toHaveBeenCalledTimes(1);

			expect(action.state).toEqual({
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);
		});

		test('when the [Symbol.dispose]() method is called', () => {
			const abort = jest.fn();

			const action = new AsyncAction(
				function getData() {
					return Promise.resolve(true);
				},
			);
			action.addEventListener('abort', abort);

			action.start();

			expect(abort).not.toHaveBeenCalled();
			action[Symbol.dispose]();
			expect(abort).toHaveBeenCalledTimes(1);

			expect(action.state).toEqual({
				type: AsyncActionStateType.INITIAL,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);
		});
	});

	describe('aborts nothing when no action is in progress', () => {
		test('when the AbortSignal passed to start is aborted', async () => {
			const { promise, resolve } = Promise.withResolvers();
			const abort = jest.fn();

			const action = new AsyncAction(() => {
				resolve(true);
				return Promise.resolve(true);
			});
			action.addEventListener('abort', abort);

			const controller = new AbortController();
			const { signal } = controller;

			action.start({ signal });

			expect(action.state).toEqual({
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: null,
			} satisfies AsyncActionState<boolean>);

			// Use Promise.race to mirror internal use (involves two microtask queues to resolve)
			await Promise.race([promise]);

			expect(action.state).toEqual({
				type: AsyncActionStateType.SUCCESS,
				data: true,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);

			expect(abort).not.toHaveBeenCalled();
			controller.abort();
			expect(abort).not.toHaveBeenCalled();

			expect(action.state).toEqual({
				type: AsyncActionStateType.SUCCESS,
				data: true,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);
		});

		test('when the abort() method is called', async () => {
			const { promise, resolve } = Promise.withResolvers();
			const abort = jest.fn();

			const action = new AsyncAction(() => {
				resolve(true);
				return Promise.resolve(true);
			});
			action.addEventListener('abort', abort);

			action.start();

			expect(action.state).toEqual({
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: null,
			} satisfies AsyncActionState<boolean>);

			// Use Promise.race to mirror internal use (involves two microtask queues to resolve)
			await Promise.race([promise]);

			expect(action.state).toEqual({
				type: AsyncActionStateType.SUCCESS,
				data: true,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);

			expect(abort).not.toHaveBeenCalled();
			action.abort();
			expect(abort).not.toHaveBeenCalled();

			expect(action.state).toEqual({
				type: AsyncActionStateType.SUCCESS,
				data: true,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);
		});

		test('when the [Symbol.dispose]() method is called', async () => {
			const { promise, resolve } = Promise.withResolvers();
			const abort = jest.fn();

			const action = new AsyncAction(() => {
				resolve(true);
				return Promise.resolve(true);
			});
			action.addEventListener('abort', abort);

			action.start();

			expect(action.state).toEqual({
				type: AsyncActionStateType.INITIAL,
				loading: true,
				progress: null,
			} satisfies AsyncActionState<boolean>);

			// Use Promise.race to mirror internal use (involves two microtask queues to resolve)
			await Promise.race([promise]);

			expect(action.state).toEqual({
				type: AsyncActionStateType.SUCCESS,
				data: true,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);

			expect(abort).not.toHaveBeenCalled();
			action[Symbol.dispose]();
			expect(abort).not.toHaveBeenCalled();

			expect(action.state).toEqual({
				type: AsyncActionStateType.SUCCESS,
				data: true,
				loading: false,
				progress: null,
			} satisfies AsyncActionState<boolean>);
		});
	});

	describe('reports events', () => {
		test('a loadstart event on load start', () => {
			const loadstart = jest.fn();

			const action = new AsyncAction(
				() => Promise.resolve(true),
			);
			action.addEventListener('loadstart', loadstart);

			expect(loadstart).not.toHaveBeenCalled();
			action.start();
			expect(loadstart).toHaveBeenCalledTimes(1);
		});

		test('a progress event when progress is reported', async () => {
			const { promise: loadPromise, resolve: loadResolve } = Promise.withResolvers();
			const { promise: progressAPromise, resolve: progressAResolve } = Promise.withResolvers<void>();
			const { promise: progressBPromise, resolve: progressBResolve } = Promise.withResolvers<void>();

			let reportProgress: (options: number | AsyncActionProgressOptions) => void;
			const spy = jest.fn((e: ProgressEvent) => {});

			const action = new AsyncAction((options) => {
				reportProgress = options.reportProgress;

				// Use all three ways of calculating progress
				reportProgress(0);
				setTimeout(() => {
					reportProgress({ loaded: 0.1 });
					progressAResolve();
				}, 20);
				setTimeout(() => {
					reportProgress({ loaded: 50, total: 100, lengthComputable: true });
					progressBResolve();
				}, 40);
				setTimeout(() => loadResolve(true), 100);
				return loadPromise;
			});
			action.addEventListener('progress', spy);

			expect(spy).not.toHaveBeenCalled();
			action.start();
			expect(spy).toHaveBeenCalledWith(
				new ProgressEvent('progress', { loaded: 0 })
			);

			await progressAPromise;
			expect(spy).toHaveBeenCalledWith(
				new ProgressEvent('progress', { loaded: 0.1 })
			);

			await progressBPromise;
			expect(spy).toHaveBeenCalledWith(
				new ProgressEvent('progress', { loaded: 50, total: 100, lengthComputable: true })
			);

			// Use Promise.race to mirror internal use (involves two microtask queues to resolve)
			await Promise.race([loadPromise]);

			// Reporting progress while nothing is in progress does nothing
			reportProgress!(1);

			expect(spy).toHaveBeenCalledTimes(3);
		});

		test('a load event on load complete', async () => {
			const { promise, resolve } = Promise.withResolvers();
			const load = jest.fn();

			const action = new AsyncAction(
				() => {
					resolve(true);
					return Promise.resolve(true);
				},
			);
			action.addEventListener('load', load);

			action.start();

			expect(load).not.toHaveBeenCalled();
			// Use Promise.race to mirror internal use (involves two microtask queues to resolve)
			await Promise.race([promise]);
			expect(load).toHaveBeenCalledTimes(1);
		});

		test('an error event on load error', async () => {
			const { promise, resolve } = Promise.withResolvers();
			const error = jest.fn();

			const action = new AsyncAction(
				() => {
					resolve(true);
					return Promise.reject(new Error('Test rejection'));
				},
			);
			action.addEventListener('error', error);

			action.start();

			expect(error).not.toHaveBeenCalled();
			await Promise.race([promise]);
			expect(error).toHaveBeenCalledTimes(1);
		});

		test('an abort event on abort', () => {
			const abort = jest.fn();

			const action = new AsyncAction(
				function getData() {
					return Promise.resolve(true);
				},
			);
			action.addEventListener('abort', abort);

			const controller = new AbortController();
			const { signal } = controller;

			action.start({ signal });

			expect(abort).not.toHaveBeenCalled();
			controller.abort();
			expect(abort).toHaveBeenCalledTimes(1);
		});

		describe('a loadend event on load end', () => {
			test('when load succeeds', async () => {
				const { promise, resolve } = Promise.withResolvers();
				const loadend = jest.fn();

				const action = new AsyncAction(
					() => {
						resolve(true);
						return Promise.resolve(true);
					},
				);
				action.addEventListener('loadend', loadend);

				action.start();

				expect(loadend).not.toHaveBeenCalled();
				// Use Promise.race to mirror internal use (involves two microtask queues to resolve)
				await Promise.race([promise]);
				expect(loadend).toHaveBeenCalledTimes(1);
			});

			test('when load fails', async () => {
				const { promise, resolve } = Promise.withResolvers();
				const loadend = jest.fn();

				const action = new AsyncAction(
					() => {
						resolve(true);
						return Promise.reject(new Error('Test rejection'));
					},
				);
				action.addEventListener('loadend', loadend);

				action.start();

				expect(loadend).not.toHaveBeenCalled();
				await Promise.race([promise]);
				expect(loadend).toHaveBeenCalledTimes(1);
			});

			test('when load is aborted', () => {
				const loadend = jest.fn();

				const action = new AsyncAction(
					function getData(options) {
						return Promise.resolve(true);
					},
				);
				action.addEventListener('loadend', loadend);

				const controller = new AbortController();
				const { signal } = controller;

				action.start({ signal });

				expect(loadend).not.toHaveBeenCalled();
				controller.abort();
				expect(loadend).toHaveBeenCalledTimes(1);
			});
		});
	});

	describe('provides a "finished" promise', () => {
		test('that resolves to the result of a successful action', async () => {
			const action = new AsyncAction(() => Promise.resolve(true));

			action.start();

			await expect(action.finished).resolves.toBe(true);
		});

		test('that rejects if the action is aborted', async () => {
			const action = new AsyncAction(() => Promise.resolve(true));

			action.start();
			const promise = action.finished;
			action.abort();

			await expect(promise).rejects.toEqual(
				new Error('Action was aborted')
			);
		});

		test('that rejects if the action encounters an error', async () => {
			const action = new AsyncAction(() => Promise.reject(new Error('Test error')));

			action.start();

			await expect(action.finished).rejects.toEqual(
				new Error('Test error')
			);
		});

		test('that is the same Promise every time for the same start call', async () => {
			const action = new AsyncAction(() => Promise.resolve(true));

			const promiseA = action.finished;

			action.start();

			const promiseB = action.finished;

			expect(promiseA).toBe(promiseB);

			// Return Promise so test doesn't break
			return action.finished;
		});

		test('that can be retrieved before calling start', async () => {
			const action = new AsyncAction(() => Promise.resolve(true));

			const finished = action.finished;
			action.start();

			await expect(finished).resolves.toBe(true);
		});

		test('that can be retrieved while the action is in progress', async () => {
			const action = new AsyncAction(() => Promise.resolve(true));

			action.start();
			const finished = action.finished;

			await expect(finished).resolves.toBe(true);
		});

		test('that can be reused for later action runs', async () => {
			let count = 0;
			const action = new AsyncAction(() => {
				count += 1;
				return Promise.resolve(count);
			});

			const finishedA = action.finished;
			action.start();

			await expect(finishedA).resolves.toBe(1);

			const finishedB = action.finished;
			action.start();

			await expect(finishedB).resolves.toBe(2);
		});
	});
});
