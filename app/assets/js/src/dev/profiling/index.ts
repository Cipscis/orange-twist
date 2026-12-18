export { measureSync } from './measureSync';
export { measureAsync } from './measureAsync';
export { measureAction } from './measureAction';
export { nextPaint } from './nextPaint';

// Definition copied from https://developer.chrome.com/docs/devtools/performance/extension

export type DevToolsColour =
	'primary' | 'primary-light' | 'primary-dark' | 'secondary' | 'secondary-light' | 'secondary-dark' | 'tertiary' | 'tertiary-light' | 'tertiary-dark' | 'error';

declare global {
	interface Console {
		/**
		 * Adds an event to the Chromium Performance panel while tracing.
		 *
		 * @param label The label for the timing entry.
		 * @param start (Optional) Start time: A timestamp (e.g., from performance.now()), or the name of a previous console.timeStamp(). Uses current time if undefined.
		 * @param end (Optional) End time: A timestamp (e.g., from performance.now()), or the name of a previous console.timeStamp(). Creates an instant event if undefined.
		 * @param trackName (Optional) The name of the custom track.
		 * @param trackGroup (Optional) The name of the track group (which groups multiple tracks).
		 * @param colour (Optional) The colour of the entry, must be one of the DevToolsColor values.
		 * @param data (Optional) An object with custom data. If it has 'url' and 'description' properties, a special link is shown in the Summary tab.
		 */
		timeStamp(
			label: string,
			start?: string | number,
			end?: string | number,
			trackName?: string,
			trackGroup?: string,
			colour?: DevToolsColour,
			/** Any other custom data will be displayed in a navigable JSON tree. */
			data?: Record<string, unknown>
		): void;
	}
}
