import {
	h,
	type ComponentChildren,
	type JSX,
} from 'preact';
import type Preact from 'preact';
import {
	useCallback,
	useEffect,
	useState,
} from 'preact/hooks';

import type { DefaultsFor } from 'utils/DefaultsFor';

import { AccordionScrollBehaviour } from './AccordionScrollBehaviour';
import { useAccordionScrollBehaviour } from './useAccordionScrollBehaviour';

export interface AccordionProps {
	/**
	 * An optional string to add to the CSS class attribute for the `Accordion`'s `<details>` element.
	 */
	class?: string;
	/**
	 * An external control for the open/closed state of the `Accordion`.
	 *
	 * Setting this does not prevent the `Accordion` from being able to manage its own internal state. But setting or changing it will override that internal state.
	 *
	 * @default {false}
	 */
	open?: boolean;

	/**
	 * The string or JSX to use for the contents of the `Accordion`'s `<summary>` element.
	 */
	summary: string | JSX.Element;
	/**
	 * An optional string to add to the CSS class attribute for the `Accordion`'s `<summary>` element.
	 */
	summaryClass?: string;
	/**
	 * A callback to bind to the `Accordion`'s `<details>` element's `'toggle'` event.
	 *
	 * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/toggle_event `HTMLElement`: toggle event || MDN Reference}
	 */
	onToggle?: (this: HTMLDetailsElement, event: Preact.TargetedEvent<HTMLDetailsElement, Event>) => void;
	/**
	 * An option to determine how the viewport scrolls when opening or closing the `Accordion`.
	 */
	scrollBehaviour?: AccordionScrollBehaviour;

	/**
	 * The contents of the `Accordion` to show when it is opened.
	 */
	children: ComponentChildren;
}

const accordionDefaultProps = {
	open: false,
	scrollBehaviour: AccordionScrollBehaviour.AUTO,
} as const satisfies DefaultsFor<Omit<AccordionProps, 'class' | 'summaryClass' | 'onToggle'>>;

/**
 * An expandable disclosure component.
 *
 * For `Accordion`s that are initially rendered closed, their children will not be rendered. When the `Accordion` is opened, or appears about to be opened, the children will be rendered at that point.
 */
export function Accordion(props: AccordionProps): JSX.Element {
	const {
		class: className,
		open,

		summary,
		summaryClass,
		onToggle,
		scrollBehaviour,

		children,
	} = {
		...accordionDefaultProps,
		...props,
	};

	const [isOpen, setIsOpenInternal] = useState(open);

	// Children are not initially rendered for closed `Accordion` components, but will remain rendered once they have been opened.
	const [renderChildren, setRenderChildren] = useState(isOpen);

	const setIsOpen = useCallback((open: boolean) => {
		setIsOpenInternal(open);
		if (open) {
			setRenderChildren(true);
		}
	}, []);

	const {
		detailsRef,
		summaryRef,
	} = useAccordionScrollBehaviour({
		isOpen,
		renderChildren,
		scrollBehaviour,
	});

	// Render children if it looks like the accordion is about to be opened
	useEffect(() => {
		if (renderChildren) {
			return;
		}

		const summary = summaryRef.current;
		if (!summary) {
			return;
		}

		const controller = new AbortController();
		const { signal } = controller;

		summary.addEventListener('mouseenter', () => setRenderChildren(true), { signal });
		summary.addEventListener('focusin', () => setRenderChildren(true), { signal });

		return () => controller.abort();
	}, [renderChildren, summaryRef]);

	// Update open state if prop changes
	useEffect(() => {
		setIsOpen(open);
	}, [setIsOpen, open]);

	/**
	 * When the `<details>` element is toggled, keep internal `isOpen` state in sync and call `onToggle` callback if available.
	 */
	const handleToggle: Preact.GenericEventHandler<HTMLDetailsElement> = useCallback((e) => {
		const detailsEl = e.currentTarget;
		setIsOpen(detailsEl.open);

		if (onToggle) {
			onToggle.call(detailsEl, e);
		}
	}, [setIsOpen, onToggle]);

	return <details
		class={className}
		open={isOpen}
		onToggle={handleToggle}
		ref={detailsRef}
	>
		<summary class={summaryClass} ref={summaryRef}>{summary}</summary>
		{(renderChildren || isOpen) && children}
	</details>;
}
