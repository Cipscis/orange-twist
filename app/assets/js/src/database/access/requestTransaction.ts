import type { ObjectStoreName } from '../metadata';
import { getDatabase } from '../utils';

let transactionPromise: null | Promise<IDBTransaction> = null;
let requestedMode: IDBTransactionMode = 'readonly';
const requestedObjectStores = new Set<ObjectStoreName>();

/**
 * Registers interest for a database transaction with write access to a set of object stores.
 *
 * Multiple requests can be made concurrently, which will result in a single transaction with access to all requested data stores, allowing for efficient use of database transactions.
 */
export async function requestTransaction(
	objectStores: Iterable<ObjectStoreName>,
	mode: IDBTransactionMode,
): Promise<IDBTransaction> {
	// Register interest for requested object stores
	for (const store of objectStores) {
		requestedObjectStores.add(store);
	}

	// Register interest for requested mode
	if (mode === 'readwrite') {
		requestedMode = mode;
	}

	if (transactionPromise) {
		// Another request is handling fulfilling the promise
		return transactionPromise;
	}

	// Resolve a promise to a transaction with all requested object stores
	const { promise, resolve } = Promise.withResolvers<IDBTransaction>();
	transactionPromise = promise;

	// Allow time for more requests to accumulate while getting the database
	const startWait = performance.now();
	const db = await getDatabase();
	const startTransaction = performance.now();
	const duration = startTransaction - startWait;
	console.timeStamp(
		`[wait] ${requestedMode} ${Array.from(requestedObjectStores)}`,
		startWait,
		startTransaction,
		'IDB Transactions',
		'Orange Twist',
		duration > 16
			? 'error'
			: requestedMode === 'readonly'
				? 'primary-light'
				: 'secondary-light'
	);
	const transaction = db.transaction(
		Array.from(requestedObjectStores),
		requestedMode,
	);
	transaction.addEventListener('complete', () => {
		console.timeStamp(
			`${transaction.mode} ${Array.from(transaction.objectStoreNames)}`,
			startTransaction,
			undefined,
			'IDB Transactions',
			'Orange Twist',
			transaction.mode === 'readonly' ? 'primary' : 'secondary',
		);
	});
	transaction.addEventListener('abort', () => {
		console.timeStamp(
			`${transaction.mode} ${Array.from(transaction.objectStoreNames)} abort`,
			startTransaction,
			undefined,
			'IDB Transactions',
			'Orange Twist',
			'error',
		);
	});
	transaction.addEventListener('error', () => {
		console.timeStamp(
			`${transaction.mode} ${Array.from(transaction.objectStoreNames)} abort`,
			startTransaction,
			undefined,
			'IDB Transactions',
			'Orange Twist',
			'error',
		);
	});

	// Clean up requested information
	transactionPromise = null;
	requestedMode = 'readonly';
	requestedObjectStores.clear();

	resolve(transaction);

	return promise;
}
