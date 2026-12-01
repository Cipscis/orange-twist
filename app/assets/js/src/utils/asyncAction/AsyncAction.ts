import { extractError } from '../extractError';

import { AsyncActionStateType } from './AsyncActionStateType';
import type { AsyncActionState } from './AsyncActionState';

export interface AsyncActionProgressOptions extends Pick<
	ProgressEventInit, 'lengthComputable' | 'loaded' | 'total'
> {
	loaded: number;
}

export interface AsyncActionFnOptions {
	/**
	 * An `AbortSignal`. If it is aborted, the asynchronous operation should also be aborted.
	 */
	signal: AbortSignal;

	/**
	 * A function for reporting progress to the `AsyncActionState` while an action is in progress.
	 *
	 * The `loaded` value is used for reporting progress. If `total` is also present, then `loaded/total` will be reported instead.
	 */
	reportProgress: (options: number | AsyncActionProgressOptions) => void;
}

export interface AsyncActionFn<T, A extends unknown[] = []> {
	(options: AsyncActionFnOptions, ...args: A): Promise<T>;
}

export interface AsyncActionStartOptions extends Omit<AsyncActionFnOptions, 'reportProgress'> {}

/**
 * A representation of an asynchronously operation.
 *
 * To load data, call the {@linkcode AsyncAction["start"] start} method. The internal state will be updated automatically, and can be watched via event listeners.
 */
// This class is intentionally modified with declaration merging to make event binding easier
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export class AsyncAction<T, A extends unknown[] = []> extends EventTarget {
	#state: AsyncActionState<T>;
	/**
	 * An {@linkcode AsyncActionState} representing the current loading state of the represented data, which is updated automatically when in observing mode.
	 */
	get state(): AsyncActionState<T> {
		return this.#state;
	}

	#startAbortController: AbortController | null;
	#finishedAbortController: AbortController | null;

	#start: AsyncActionFn<T, A>;

	constructor(
		/**
		 * A method to perform the asynchronous operation that should be represented by the {@linkcode AsyncAction} instance.
		 */
		fn: AsyncActionFn<T, A>,
	) {
		super();

		this.#state = {
			type: AsyncActionStateType.INITIAL,
			loading: false,
			progress: null,
		};

		this.#startAbortController = null;
		this.#finishedAbortController = null;
		this.#finished = null;

		this.#start = fn;
	}

	#reportProgress(options: number | AsyncActionProgressOptions): void {
		if (!this.#startAbortController) {
			// No action is in progress
			return;
		}

		const [progress, eventInit] = (() => {
			if (typeof options === 'number') {
				return [options, { loaded: options }];
			}

			let progress = options.loaded;
			if (typeof options.total === 'number') {
				progress = progress / options.total;
			}
			return [progress, options];
		})();

		this.#state = {
			...this.#state,
			progress,
		};
		this.dispatchEvent(new ProgressEvent('progress', eventInit));
	}

	#finished: Promise<T> | null;
	/**
	 * A {@linkcode Promise} that will resolve to the result of the current or next call to {@linkcode AsyncAction.start start}. If the action is aborted or encounters an error, this {@linkcode Promise} will reject instead.
	 */
	get finished(): Promise<T> {
		if (this.#finished) {
			return this.#finished;
		}

		this.#finishedAbortController = new AbortController();
		const { signal } = this.#finishedAbortController;

		const { promise, resolve, reject } = Promise.withResolvers<T>();

		this.addEventListener(
			'load',
			function () {
				resolve(this.state.data);
			},
			{ signal },
		);
		this.addEventListener(
			'error',
			function () {
				reject(this.state.error);
			},
			{ signal },
		);
		this.addEventListener(
			'abort',
			function () {
				reject(new Error('Action was aborted'));
			},
			{ signal },
		);
		this.addEventListener(
			'loadend',
			() => {
				if (this.#finishedAbortController) {
					this.#finished = null;
					this.#finishedAbortController.abort();
					this.#finishedAbortController = null;
				}
			},
			{ signal }
		);

		this.#finished = promise;
		return this.#finished;
	}

	/**
	 * Handle loading the data, updating the internal {@linkcode AsyncActionState}, and firing the relevant `'loadstart'`, `'load'`, `'error'`, and `'loadend'` {@linkcode ProgressEvent}s.
	 *
	 * The {@linkcode Promise} returned from `start()` will always resolve to `undefined`, even if the action is aborted or enters an error state.
	 *
	 * @see {@linkcode AsyncAction.finished finished} For a {@linkcode Promise} that resolves to the value returned by the action, or rejects if the action fails or is aborted.
	 */
	async start(options?: AsyncActionStartOptions, ...args: A): Promise<void> {
		this.abort();

		this.#startAbortController = new AbortController();

		const signals = [this.#startAbortController.signal];
		if (options?.signal) {
			signals.push(options.signal);
		}
		const signal = AbortSignal.any(signals);

		const startPromise = this.#start({
			signal,
			reportProgress: this.#reportProgress.bind(this),
		}, ...args);
		const {
			promise: abortPromise,
			resolve: abortResolve,
		} = Promise.withResolvers<void>();

		signal.addEventListener('abort', () => {
			if (!this.#state.loading) {
				// Aborting only makes sense during a loading operation
				return;
			}

			// Reset state and fire events synchronously
			this.#state = {
				...this.#state,
				loading: false,
				progress: null,
			};
			this.dispatchEvent(new ProgressEvent('abort'));
			this.dispatchEvent(new ProgressEvent('loadend'));
			abortResolve();
		});

		this.#state = {
			...this.state,
			loading: true,
		};

		// Get the data, enter success or error state correspondingly, and fire necessary events
		this.dispatchEvent(new ProgressEvent('loadstart'));
		try {
			const data = await Promise.race([startPromise, abortPromise]);

			if (signal.aborted) {
				return;
			} else {
				this.#state = {
					type: AsyncActionStateType.SUCCESS,
					// This type assertion is safe because if `signal.aborted` is `false` that means `getDataPromise` resolved first
					data: data as T,
					loading: false,
					progress: null,
				};
				this.dispatchEvent(new ProgressEvent('load'));
			}
		} catch (e) {
			this.#state = {
				type: AsyncActionStateType.ERROR,
				error: extractError(e),
				loading: false,
				progress: null,
			};
			this.dispatchEvent(new ProgressEvent('error'));
		} finally {
			this.#startAbortController = null;
			this.dispatchEvent(new ProgressEvent('loadend'));
		}
	}

	abort(): void {
		if (!this.#startAbortController) {
			// No action is in progress, so there's nothing to abort
			return;
		}

		this.#startAbortController.abort();
		this.#startAbortController = null;
	}

	[Symbol.dispose](): void {
		this.abort();

		if (this.#finishedAbortController) {
			this.#finishedAbortController.abort();
			this.#finishedAbortController = null;
		}
	}
}

interface AsyncActionEventMap {
	loadstart: [ProgressEvent, AsyncActionStateType];
	progress: [ProgressEvent, AsyncActionStateType];
	loadend: [ProgressEvent, AsyncActionStateType];
	load: [ProgressEvent, typeof AsyncActionStateType.SUCCESS];
	error: [ProgressEvent, typeof AsyncActionStateType.ERROR];
	abort: [ProgressEvent, AsyncActionStateType];
}

// Use declaration merging to give hints about event listeners
export interface AsyncAction<T, A extends unknown[] = []> {
	addEventListener<
		K extends keyof AsyncActionEventMap
	>(
		type: K,
		listener: (
			this: AsyncAction<T, A> & {
				state: Extract<
					AsyncAction<T, A>['state'],
					{ type: AsyncActionEventMap[K][1]; }
				>;
			},
			ev: AsyncActionEventMap[K][0]
		) => void,
		options?: boolean | AddEventListenerOptions,
	): void;
	addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;

	removeEventListener<
		K extends keyof AsyncActionEventMap
	>(
		type: K,
		listener: (
			this: AsyncAction<T, A> & {
				state: Extract<
					AsyncAction<T, A>['state'],
					{ type: AsyncActionEventMap[K][1]; }
				>;
			},
			ev: AsyncActionEventMap[K][0]
		) => void,
		options?: boolean | EventListenerOptions,
	): void;
	removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}
