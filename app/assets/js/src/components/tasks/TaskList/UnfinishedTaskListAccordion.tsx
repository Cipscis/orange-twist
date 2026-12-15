import { h, type JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';

import { requestDBIdleCallback } from 'database';

import { Accordion } from 'components/shared';

import { UnfinishedTaskList } from './UnfinishedTaskList';

/**
 * Renders an accordion containing a list of all unfinished tasks. Auto-expands when it's close to entering the viewport, but not during the first moments of loading.
 */
export function UnfinishedTaskListAccordion(): JSX.Element {
	const [open, setOpen] = useState(false);

	// Use an IntersectionObserver to automatically expand the accordion once it comes into view, but not within the very first moments of loading when it may still be in view
	useEffect(() => {
		if (open) {
			return;
		}

		const controller = new AbortController();
		const { signal } = controller;

		requestDBIdleCallback(() => {
			setOpen(true);
		}, { signal });

		return () => controller.abort();
	}, [open]);

	return <div>
		<Accordion
			class="orange-twist__section"
			summary={
				<h2 class="orange-twist__title">Tasks</h2>
			}
			open={open}
		>
			<UnfinishedTaskList />
		</Accordion>
	</div>;
}
