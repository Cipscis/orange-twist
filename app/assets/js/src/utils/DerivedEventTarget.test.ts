import {
	describe,
	expect,
	jest,
	test,
} from '@jest/globals';

import { DerivedEventTarget } from './DerivedEventTarget';

describe('DerivedEventTarget', () => {
	test('fires listeners for derived events when the root event is fired', () => {
		const listenerA = jest.fn();
		const listenerB = jest.fn();

		const target = new DerivedEventTarget();
		target.addEventListener('root/A', listenerA);
		target.addEventListener('root/B', listenerB);

		expect(listenerA).not.toHaveBeenCalled();
		expect(listenerB).not.toHaveBeenCalled();

		target.dispatchEvent(new Event('root'));

		expect(listenerA).toHaveBeenCalledTimes(1);
		expect(listenerB).toHaveBeenCalledTimes(1);
	});

	test('fires listeners for root events when derived events are fired', () => {
		const listener = jest.fn();

		const target = new DerivedEventTarget();
		target.addEventListener('root', listener);

		expect(listener).not.toHaveBeenCalled();

		target.dispatchEvent(new Event('root/A'));
		expect(listener).toHaveBeenCalledTimes(1);

		target.dispatchEvent(new Event('root/B'));
		expect(listener).toHaveBeenCalledTimes(2);
	});

	test('fires listeners for derived events only when that derived event is fired', () => {
		const listenerA = jest.fn();
		const listenerB = jest.fn();

		const target = new DerivedEventTarget();
		target.addEventListener('root/A', listenerA);
		target.addEventListener('root/B', listenerB);

		expect(listenerA).not.toHaveBeenCalled();
		expect(listenerB).not.toHaveBeenCalled();

		target.dispatchEvent(new Event('root/A'));
		expect(listenerA).toHaveBeenCalledTimes(1);
		expect(listenerB).not.toHaveBeenCalled();

		target.dispatchEvent(new Event('root/B'));
		expect(listenerA).toHaveBeenCalledTimes(1);
		expect(listenerB).toHaveBeenCalledTimes(1);
	});
});
