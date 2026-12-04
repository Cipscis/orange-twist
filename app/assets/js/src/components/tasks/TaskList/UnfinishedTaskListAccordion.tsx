import { h, type JSX } from 'preact';
import {
	useEffect,
	useMemo,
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

	const [intersected, setIntersected] = useState(false);

	const observer = useMemo(() => {
		return new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						setIntersected(true);
					}
				}
			},
			{
				rootMargin: '100px 0px',
			},
		);
	}, []);

	// Use an IntersectionObserver to automatically expand the accordion once it comes into view, but not within the very first moments of loading when it may still be in view
	useEffect(() => {
		if (intersected) {
			return;
		}

		const accordion = accordionRef.current;
		if (!accordion) {
			return;
		}

		const controller = new AbortController();
		const { signal } = controller;

		function observeAccordion(accordion: HTMLElement) {
			requestAsyncCallback((deadline) => {
				if (
					!deadline.didTimeout &&
					deadline.timeRemaining() < 16.7
				) {
					observeAccordion(accordion);
					return;
				}

				observer.observe(accordion);
				signal.addEventListener(
					'abort',
					() => observer.disconnect(),
				);
			}, { signal });
		}
		observeAccordion(accordion);

		return () => controller.abort();
	}, [observer, intersected]);

	return <div ref={accordionRef}>
		<Accordion
			class="orange-twist__section"
			summary={
				<h2 class="orange-twist__title">Tasks</h2>
			}
			open={intersected}
		>
			<UnfinishedTaskList />
		</Accordion>
	</div>;
}
