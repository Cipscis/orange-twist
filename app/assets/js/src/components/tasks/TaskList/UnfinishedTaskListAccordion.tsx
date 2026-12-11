import { h, type JSX } from 'preact';
import {
	useEffect,
	useRef,
	useState,
} from 'preact/hooks';

import { requestAsyncCallback } from 'utils/requestAsyncCallback';

import { Accordion } from 'components/shared';

import { UnfinishedTaskList } from './UnfinishedTaskList';

/**
 * Renders an accordion containing a list of all unfinished tasks. Auto-expands when it's close to entering the viewport, but not during the first moments of loading.
 */
export function UnfinishedTaskListAccordion(): JSX.Element {
	const accordionRef = useRef<HTMLDivElement>(null);

	const [open, setOpen] = useState(false);

	// Use an IntersectionObserver to automatically expand the accordion once it comes into view, but not within the very first moments of loading when it may still be in view
	useEffect(() => {
		if (open) {
			return;
		}

		const accordion = accordionRef.current;
		if (!accordion) {
			return;
		}

		const controller = new AbortController();
		const { signal } = controller;

		function openAccordionWhenIdle(accordion: HTMLElement) {
			requestAsyncCallback((deadline) => {
				if (
					!deadline.didTimeout &&
					deadline.timeRemaining() < 16.7
				) {
					openAccordionWhenIdle(accordion);
					return;
				}

				setOpen(true);
			}, { signal });
		}
		openAccordionWhenIdle(accordion);

		return () => controller.abort();
	}, [open]);

	return <div ref={accordionRef}>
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
