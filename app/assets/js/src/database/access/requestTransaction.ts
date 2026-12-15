import { queueMacrotask } from 'utils/queueMacrotask';
import type { ObjectStoreName } from '../metadata';
import { getDatabase } from '../utils';

let transactionPromise: null | Promise<IDBTransaction> = null;
let requestedMode: IDBTransactionMode = 'readonly';
const requestedObjectStores = new Set<ObjectStoreName>();

let activeTransactionCount = 0;
let transactionGroupTotal = 0;
let transactionGroupStart: DOMHighResTimeStamp;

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
	activeTransactionCount += 1;
	transactionGroupTotal += 1;
	if (activeTransactionCount === 1) {
		transactionGroupStart = startWait;
	}
	transaction.addEventListener('complete', () => {
		activeTransactionCount -= 1;
		tryTrackTransactionGroupEnd();
		// TODO: JSDOM blows up on performance.mark, and providing a mock doesn't seem to work
		if (__IS_DEV__) {
			tryTrackPageLoad();
		}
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
		activeTransactionCount -= 1;
		tryTrackTransactionGroupEnd();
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

let loaded = false;
let trackPageLoadController: AbortController;
/**
 * Queue up tracking the initial page load, but only track it if no more database transactions begin after a set timeframe.
 */
function tryTrackPageLoad() {
	if (loaded) {
		return;
	}

	if (trackPageLoadController) {
		trackPageLoadController.abort();
	}
	trackPageLoadController = new AbortController();
	const { signal } = trackPageLoadController;

	const dbLoadComplete = performance.now();
	let paintComplete: DOMHighResTimeStamp;
	requestAnimationFrame(() => queueMacrotask(() => {
		paintComplete = performance.now();
	}));
	const timeout = setTimeout(() => {
		performance.mark('Page load database transactions complete', { startTime: dbLoadComplete });
		performance.mark('Page load complete', { startTime: paintComplete });
		loaded = true;
	}, 100);
	signal.addEventListener('abort', () => clearTimeout(timeout));
}

/**
 * If a transaction group has finished, track its duration to the dev tools.
 */
function tryTrackTransactionGroupEnd() {
	if (activeTransactionCount !== 0) {
		return;
	}
	console.timeStamp(
		`Transaction group (${transactionGroupTotal})`,
		transactionGroupStart,
		undefined,
		'IDB Transaction Groups',
		'Orange Twist',
	);
	transactionGroupTotal = 0;
}
