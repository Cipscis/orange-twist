import {
	afterAll,
	afterEach,
	beforeAll,
	jest,
} from '@jest/globals';

import { configMocks, mockAnimationsApi } from 'jsdom-testing-mocks';

import packageJson from '../package.json' with { type: 'json' };

/**
 * Set up a bare bones polyfill of `HTMLDialogElement`,
 * enough to allow tests to run, because it's not supported
 * in jsdom.
 *
 * @see {@link https://github.com/jsdom/jsdom/issues/3294 Any plans to add support for the HTMLDialogElement? #3294}
 * @see {@link https://github.com/jsdom/jsdom/pull/3403 Dialog Element Implementation #3403}
 */
function polyfillDialogElement() {
	HTMLDialogElement.prototype.show = jest.fn(
		function (this: HTMLDialogElement) {
			this.open = true;
			const input = this.querySelector('input');
			if (input) {
				input.focus();
			} else {
				this.focus();
			}
		}
	);

	HTMLDialogElement.prototype.showModal = jest.fn(
		function (this: HTMLDialogElement) {
			this.open = true;
			const input = this.querySelector('input');
			if (input) {
				input.focus();
			} else {
				this.focus();
			}
		}
	);

	HTMLDialogElement.prototype.close = jest.fn(
		function (this: HTMLDialogElement) {
			this.open = false;
		}
	);

	// Send close events to dialogs on "Escape" press, and close them
	document.addEventListener('keydown', ({ key }) => {
		if (key === 'Escape') {
			document.querySelectorAll('dialog').forEach((dialog) => {
				dialog.dispatchEvent(new Event('close'));
				dialog.close();
			});
		}
	});
}

/**
 * jsdom hasn't implemented window.scrollTo, so replace it
 * with a mocked function so it won't cause JavaScript errors.
 */
function mockWindowScrollto() {
	window.scrollTo = jest.fn();
}

/**
 * jsdom hasn't implemented Element.scrollIntoView, so replace it
 * with a mocked function so it won't cause JavaScript errors.
 */
function mockElementScrollIntoView() {
	window.Element.prototype.scrollIntoView = jest.fn();
}

class BroadcastChannel {
	constructor(name: string) {
		this.name = name;
	}

	name: string;

	onmessage = jest.fn();
	onmessageerror = jest.fn();
	close = jest.fn();
	postMessage = jest.fn();
	addEventListener = jest.fn();
	removeEventListener = jest.fn();
	dispatchEvent = () => true;
}

/**
 * jsdom hasn't implemented the BroadcastChannel API, so replace it
 * with a mocked version so it won't cause JavaScript errors.
 */
function mockBroadcastChannelApi() {
	window.BroadcastChannel = BroadcastChannel;
}

/**
 * jsdom hasn't implemented the CSS API, so replace it with a mocked
 * version so it won't cause JavaScript errors.
 */
function mockCSS() {
	window.CSS = {} as unknown as typeof window.CSS;

	window.CSS.supports = () => true;
}

/**
 * jsdom hasn't implemented the Performance API, so replace it with stubs to prevent errors in tests.
 */
function mockPerformanceApi() {
	const noop = () => {};

	window.performance = {
		// @ts-expect-error Noop for JSDOM tests
		mark: noop,
		// @ts-expect-error Noop for JSDOM tests
		measure: noop,
		clearMarks: noop,
		clearMeasures: noop,
	};
}

function mockConsoleTimestamp() {
	window.console.timeStamp = () => {};
}

mockBroadcastChannelApi();
mockCSS();
mockPerformanceApi();
mockConsoleTimestamp();

configMocks({
	afterEach,
	afterAll,
});
mockAnimationsApi();

beforeAll(() => {
	polyfillDialogElement();
	mockWindowScrollto();
	mockElementScrollIntoView();
});

// Define global constants usually replaced using esbuild's "define" option
Object.assign(global, {
	__VERSION__: `${packageJson.version}-test`,
	__VERSION_LINK__: 'https://www.example.com',
	__IS_DEV__: false,
	__IS_NEXT__: false,
});
