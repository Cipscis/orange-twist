/**
 * @file This file is not render-blocking, but should be kept small
 * so it can be run very early in the page load.
 *
 * It's important that none of its imports include third party
 * libraries, to keep its file size to an absolute minimum.
 */

import { initPolyfills } from './polyfill';
import { FpsCounter } from 'dev/fps-counter';
import { createElement } from 'utils/createElement';

initPolyfills();

if (navigator.serviceWorker) {
	navigator.serviceWorker.register('/service-worker.js');
}

/**
 * Insert the extra CSS file for dev CSS.
 */
function insertDevCss() {
	const cssLink = document.createElement('link');
	cssLink.rel = 'stylesheet';
	cssLink.href = '/assets/css/dev.css';
	cssLink.setAttribute('blocking', 'render');

	document.head.appendChild(cssLink);
}

/**
 * Insert the extra CSS file for preview CSS.
 */
function insertPreviewCss() {
	const cssLink = document.createElement('link');
	cssLink.rel = 'stylesheet';
	cssLink.href = '/assets/css/preview.css';
	cssLink.setAttribute('blocking', 'render');

	document.head.appendChild(cssLink);
}

/**
 * Update the document title and favicon to reflect that the app is running in dev mode.
 */
function displayPreviewMode() {
	const suffix = __IS_DEV__ ? 'Dev' : 'Next';

	document.title += ` (${suffix})`;

	const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
	if (favicon) {
		const faviconSuffix = __IS_DEV__ ? 'dev' : 'next';
		favicon.href = `/favicon-${faviconSuffix}.svg`;
	}
}

/**
 * Add a frames per second display to the UI.
 */
function displayFramesPerSecond() {
	customElements.define('fps-counter', FpsCounter);
	const fpsEl = createElement(
		'fps-counter',
		{
			className: 'fps',
		}
	);
	document.body.prepend(fpsEl);
}

if (__IS_NEXT__) {
	insertPreviewCss();
	displayPreviewMode();
}

if (__IS_DEV__) {
	insertDevCss();
	if (__SHOW_FPS_COUNTER__) {
		displayFramesPerSecond();
	}
}
