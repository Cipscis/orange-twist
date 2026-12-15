import { queueMacrotask } from 'utils/queueMacrotask';

import { getDatabase } from '../utils';
import type { ObjectStoreName } from '../metadata';

class TransactionController extends EventTarget {
	#dbPromise: Promise<IDBDatabase>;

	#transactionPromise: null | Promise<IDBTransaction>;
	#requestedMode: IDBTransactionMode;
	#requestedObjectStores: Set<ObjectStoreName>;

	#activeTransactionCount: number;
	#transactionGroupTotal: number;

	#transactionGroupStart: null | DOMHighResTimeStamp;
	#startWait: null | DOMHighResTimeStamp;
	#startTransaction: null | DOMHighResTimeStamp;

	#loaded: boolean;

	constructor() {
		super();

		this.#dbPromise = getDatabase();

		this.#transactionPromise = null;
		this.#requestedMode = 'readonly';
		this.#requestedObjectStores = new Set();

		this.#activeTransactionCount = 0;
		this.#transactionGroupTotal = 0;

		this.#transactionGroupStart = null;
		this.#startWait = null;
		this.#startTransaction = null;

		this.#loaded = false;
	}

	/**
	 * Registers interest for a database transaction with specified access to a set of object stores.
	 *
	 * Multiple requests can be made concurrently, which will result in a single transaction with access to all requested data stores, allowing for efficient use of database transactions.
	 */
	async requestTransaction(
		objectStores: Iterable<ObjectStoreName>,
		mode: IDBTransactionMode,
	): Promise<IDBTransaction> {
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

		// Allow time for more requests to accumulate while getting the database
		const transaction = this.#provisionTransaction();
		this.#trackTransactionWaitPeriod();

		resolve(transaction);

		return promise;
	}

	/**
	 * Provide an {@linkcode IDBTransaction} based on the currently selected mode and object stores.
	 *
	 * This is asynchronous because it relies on getting a handle to the database, which may involve an {@linkcode IDBRequest} to open the database.
	 *
	 * Once the database handle has been retrieved once, subsequent transactions should be provisioned in the next microtask queue.
	 */
	async #provisionTransaction(): Promise<IDBTransaction> {
		this.#startWait = performance.now();
		const db = await this.#dbPromise;
		const transaction = db.transaction(
			Array.from(this.#requestedObjectStores),
			this.#requestedMode,
		);
		this.#startTransaction = performance.now();

		this.#activeTransactionCount += 1;
		this.#transactionGroupTotal += 1;
		if (this.#activeTransactionCount === 1) {
			this.#transactionGroupStart = this.#startWait;
		}

		transaction.addEventListener('complete', () => this.#trackTransactionComplete(transaction));
		transaction.addEventListener('abort', () => this.#trackTransactionAbort(transaction));

		// Clean up requested information
		this.#transactionPromise = null;
		this.#requestedMode = 'readonly';
		this.#requestedObjectStores.clear();

		return transaction;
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
	 * If no active transactions remain, tracks the end of a transaction group.
	 */
	#tryTrackTransactionGroupEnd() {
		if (!(
			this.#activeTransactionCount === 0 &&
			this.#transactionGroupStart !== null
		)) {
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
	}

	/**
	 * Tracks the wait period for a transaction, between when it was requested and when it was provisioned.
	 */
	#trackTransactionWaitPeriod(): void {
		if (
			this.#startWait === null ||
			this.#startTransaction === null
		) {
			return;
		}

		const duration = this.#startTransaction - this.#startWait;
		console.timeStamp(
			`[wait] ${this.#requestedMode} ${Array.from(this.#requestedObjectStores)}`,
			this.#startWait,
			this.#startTransaction,
			'IDB Transactions',
			'Orange Twist',
			duration > 16
				? 'error'
				: this.#requestedMode === 'readonly'
					? 'primary-light'
					: 'secondary-light'
		);
	}

	/**
	 * Tracks the successful completion of an {@linkcode IDBTransaction}.
	 *
	 * Also tracks the completion of a transaction group, if this was the last active transaction.
	 */
	#trackTransactionComplete(transaction: IDBTransaction): void {
		this.#activeTransactionCount -= 1;
		this.#tryTrackTransactionGroupEnd();
		// TODO: JSDOM blows up on performance.mark, and providing a mock doesn't seem to work
		if (__IS_DEV__) {
			this.#tryTrackPageLoad();
		}

		if (this.#startTransaction === null) {
			return;
		}
		console.timeStamp(
			`${transaction.mode} ${Array.from(transaction.objectStoreNames)}`,
			this.#startTransaction,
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
	#trackTransactionAbort(transaction: IDBTransaction): void {
		this.#activeTransactionCount -= 1;
		this.#tryTrackTransactionGroupEnd();
		if (this.#startTransaction === null) {
			return;
		}

		console.timeStamp(
			`${transaction.mode} ${Array.from(transaction.objectStoreNames)} abort`,
			this.#startTransaction,
			undefined,
			'IDB Transactions',
			'Orange Twist',
			'error',
		);
	}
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
