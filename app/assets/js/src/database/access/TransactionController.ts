import { queueMacrotask } from 'utils/queueMacrotask';

import { getDatabase } from '../utils';
import type { ObjectStoreName } from '../metadata';

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
class TransactionController extends EventTarget {
	idle: boolean;

	#transactionPromise: null | Promise<IDBTransaction>;
	#requestedMode: IDBTransactionMode;
	#requestedObjectStores: Set<ObjectStoreName>;

	/** The number of currently active transactions. Used for tracking. */
	#activeTransactionCount: number;
	/** The total number of transactions in a group. Reported in tracking */
	#transactionGroupTotal: number;

	/** When the current transaction group started */
	#transactionGroupStart: null | DOMHighResTimeStamp;

	#loaded: boolean;

	constructor() {
		super();

		this.idle = true;

		this.#transactionPromise = null;
		this.#requestedMode = 'readonly';
		this.#requestedObjectStores = new Set();

		this.#activeTransactionCount = 0;
		this.#transactionGroupTotal = 0;

		this.#transactionGroupStart = null;

		this.#loaded = false;
	}

	/**
	 * Registers interest for a database transaction with specified access to a set of object stores.
	 *
	 * Multiple requests can be made concurrently, which will result in a single transaction with access to all requested data stores, allowing for efficient use of database transactions.
	 */
	requestTransaction(
		objectStores: Iterable<ObjectStoreName>,
		mode: IDBTransactionMode,
	): Promise<IDBTransaction> {
		this.idle = false;
		const startWait = performance.now();

		// Register interest for requested object stores
		for (const store of objectStores) {
			this.#requestedObjectStores.add(store);
		}

		// Register interest for requested mode
		if (mode === 'readwrite') {
			this.#requestedMode = mode;
		}

		if (this.#transactionPromise) {
			// Another request is handling fulfilling the promise
			return this.#transactionPromise;
		}

		// Resolve a promise to a transaction with all requested object stores
		const { promise, resolve } = Promise.withResolvers<IDBTransaction>();
		this.#transactionPromise = promise;

		if (this.#transactionGroupStart === null) {
			this.#transactionGroupStart = startWait;
		}
		const transactionPromise = this.#provisionTransaction(startWait);
		resolve(transactionPromise);

		return promise;
	}

	/**
	 * Provide an {@linkcode IDBTransaction} based on the currently selected mode and object stores.
	 *
	 * This is asynchronous because it relies on getting a handle to the database, which may involve an {@linkcode IDBRequest} to open the database.
	 *
	 * Once the database handle has been retrieved once, subsequent transactions should be provisioned in the next microtask queue.
	 */
	async #provisionTransaction(
		startWait: DOMHighResTimeStamp
	): Promise<IDBTransaction> {
		// Allow time for more requests to accumulate while getting the database
		const db = await getDatabase();
		const transaction = db.transaction(
			Array.from(this.#requestedObjectStores),
			this.#requestedMode,
		);
		const startTransaction = performance.now();

		this.#activeTransactionCount += 1;
		this.#transactionGroupTotal += 1;
		transaction.addEventListener('complete', () => this.#trackTransactionComplete(transaction, startTransaction));
		transaction.addEventListener('abort', () => this.#trackTransactionAbort(transaction, startTransaction));

		// Clean up requested information
		this.#transactionPromise = null;
		this.#requestedMode = 'readonly';
		this.#requestedObjectStores.clear();

		this.#trackTransactionWaitPeriod(
			startWait,
			startTransaction,
		);

		return transaction;
	}

	/**
	 * Tracks the successful completion of an {@linkcode IDBTransaction}.
	 *
	 * Also tracks the completion of a transaction group, if this was the last active transaction.
	 */
	#trackTransactionComplete(
		transaction: IDBTransaction,
		startTransaction: DOMHighResTimeStamp,
	): void {
		this.#activeTransactionCount -= 1;
		this.#tryDispatchTransactionGroupCompleteEvent();

		if (startTransaction === null) {
			return;
		}
		console.timeStamp(
			`${transaction.mode} ${Array.from(transaction.objectStoreNames)}`,
			startTransaction,
			undefined,
			'IDB Transactions',
			'Orange Twist',
			transaction.mode === 'readonly' ? 'primary' : 'secondary',
		);
	}

	/**
	 * Tracks an {@linkcode IDBTransaction} that was aborted, either manually or as a result of an error on an {@linkcode IDBRequest}.
	 *
	 * Also tracks the completion of a transaction group, if this was the last active transaction.
	 */
	#trackTransactionAbort(
		transaction: IDBTransaction,
		startTransaction: null | DOMHighResTimeStamp
	): void {
		this.#activeTransactionCount -= 1;
		this.#tryDispatchTransactionGroupCompleteEvent();
		if (startTransaction === null) {
			return;
		}

		console.timeStamp(
			`${transaction.mode} ${Array.from(transaction.objectStoreNames)} abort`,
			startTransaction,
			undefined,
			'IDB Transactions',
			'Orange Twist',
			'error',
		);
	}

	/**
	 * Track the completion of page load database transactions, and the page load itself on the next paint.
	 *
	 * Does nothing if page load has already been tracked.
	 */
	#tryTrackPageLoad() {
		if (this.#loaded) {
			return;
		}
		this.#loaded = true;

		performance.mark('Page load database transactions complete');
		requestAnimationFrame(() => queueMacrotask(() => {
			performance.mark('Page load complete');
		}));
	}

	/**
	 * If there are no active transactions, dispatches a `transactionGroupComplete` event.
	 */
	#tryDispatchTransactionGroupCompleteEvent() {
		if (this.#activeTransactionCount !== 0) {
			return;
		}

		// TODO: JSDOM blows up on performance.mark, and providing a mock doesn't seem to work
		if (__IS_DEV__) {
			this.#tryTrackPageLoad();
		}

		this.idle = true;
		this.dispatchEvent(new Event('transactionGroupComplete'));

		this.#trackTransactionGroupEnd();
	}

	/**
	 * Tracks the end of a transaction group.
	 */
	#trackTransactionGroupEnd() {
		if (this.#transactionGroupStart === null) {
			return;
		}
		console.timeStamp(
			`Transaction group (${this.#transactionGroupTotal})`,
			this.#transactionGroupStart,
			undefined,
			'IDB Transaction Groups',
			'Orange Twist',
		);
		this.#transactionGroupTotal = 0;
		this.#transactionGroupStart = null;
	}

	/**
	 * Tracks the wait period for a transaction, between when it was requested and when it was provisioned.
	 */
	#trackTransactionWaitPeriod(
		startWait: DOMHighResTimeStamp,
		startTransaction: DOMHighResTimeStamp,
	): void {
		const duration = startTransaction - startWait;
		console.timeStamp(
			`[wait] ${this.#requestedMode} ${Array.from(this.#requestedObjectStores)}`,
			startWait,
			startTransaction,
			'IDB Transactions',
			'Orange Twist',
			duration > 16
				? 'error'
				: this.#requestedMode === 'readonly'
					? 'primary-light'
					: 'secondary-light'
		);
	}
}

interface TransactionControllerEventMap {
	transactionGroupComplete: Event;
}

// Use declaration merging to give hints about event listeners
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
interface TransactionController {
	addEventListener<
		K extends keyof TransactionControllerEventMap
	>(
		type: K,
		listener: (
			ev: TransactionControllerEventMap[K]
		) => void,
		options?: boolean | AddEventListenerOptions,
	): void;
	addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;

	removeEventListener<
		K extends keyof TransactionControllerEventMap
	>(
		type: K,
		listener: (
			ev: TransactionControllerEventMap[K]
		) => void,
		options?: boolean | EventListenerOptions,
	): void;
	removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

let transactionController: TransactionController;

/**
 * Retrieve a singleton instance of the {@linkcode TransactionController} class, which provisions {@linkcode IDBTransaction}s.
 */
export function getTransactionController(): TransactionController {
	if (transactionController) {
		return transactionController;
	}

	transactionController = new TransactionController();
	return transactionController;
}
