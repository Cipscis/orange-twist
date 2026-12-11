/**
 * An {@linkcode EventTarget} with special handling for derived event types of the form "root/subtype".
 *
 * When a root event is dispatched, all listeners for events derived from that root will be fired.
 *
 * When a derived event is dispatched, all listeners for its root event will be fired. But only that specific type of derived event will be fired.
 *
 * For example, if there are listeners for `root`, `root/A`, and `root/B`
 *
 * - Dispatch `root`, all three listeners fire
 * - Dispatch `root/A`, `root` and `root/A` fire but `root/B` does not
 */
export class DerivedEventTarget extends EventTarget {
	#derivedEventNames: Map<string, Set<string>>;

	constructor() {
		super();

		this.#derivedEventNames = new Map();
	}

	/**
	 * Retrieves the root name for a derived event name. If a non-derived event name is passed, returns `null`.
	 */
	static getDerivedEventRootName(type: string): string | null {
		const derivedEventNameMatch = type.match(/(^.+?)\/.+/);
		if (!derivedEventNameMatch) {
			return null;
		}

		const rootName = derivedEventNameMatch[1];
		return rootName;
	}

	dispatchEvent(event: Event): boolean {
		let result = super.dispatchEvent(event);

		const derivedEventRootName = DerivedEventTarget.getDerivedEventRootName(event.type);
		if (derivedEventRootName !== null) {
			result = result && this.#dispatchDerivedEventToRootListeners(event, derivedEventRootName);
		} else {
			result = result && this.#dispatchRootEventToDerivedListeners(event);
		}

		return result;
	}

	#dispatchRootEventToDerivedListeners(event: Event): boolean {
		// If this is a root event, fire listeners for any derived events using this root that have had listeners added
		const derivedEventNames = this.#derivedEventNames.get(event.type);
		if (!derivedEventNames) {
			return true;
		}

		let result = true;
		for (const derivedEventName of derivedEventNames) {
			result = result && super.dispatchEvent(new Event(derivedEventName, event));
		}

		return result;
	}

	#dispatchDerivedEventToRootListeners(event: Event, rootName: string): boolean {
		// If this is a derived event, fire listeners for the root event
		return super.dispatchEvent(new Event(rootName, event));
	}

	addEventListener(type: string, callback: EventListenerOrEventListenerObject | null, options?: AddEventListenerOptions | boolean): void {
		super.addEventListener(type, callback, options);

		const rootName = DerivedEventTarget.getDerivedEventRootName(type);
		if (rootName !== null) {
			const derivedNamesForRoot = this.#derivedEventNames.getOrInsert(rootName, new Set());

			derivedNamesForRoot.add(type);
		}
	}
}
