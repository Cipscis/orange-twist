import { h } from 'preact';

import {
	afterEach,
	beforeAll,
	beforeEach,
	describe,
	expect,
	jest,
	test,
} from '@jest/globals';
import '@testing-library/jest-dom/jest-globals';

import { cleanup, render } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';

import { addCommandListener, registerCommand } from 'registers/commands';
import { Command } from 'types/Command';
import {
	insertTestData,
	SaveType,
	type SaveAction,
} from 'database';

import { TaskStatusPickerSync } from './TaskStatusPickerSync';

describe('TaskStatusPickerSync', () => {
	beforeAll(() => registerCommand(Command.DATA_SAVE, { name: 'Save data' }));
	beforeEach(() => insertTestData());

	afterEach(() => cleanup());

	test('renders its task\'s status', async () => {
		const { findByTitle } = render(<TaskStatusPickerSync
			status={3}
			setStatus={async () => {}}
			taskId={1}
		/>);

		expect(await findByTitle('Completed (click to edit)')).toBeInTheDocument();
	});

	test('edits a task\'s status directly', async () => {
		const user = userEvent.setup();
		const saveSpy = jest.fn(async (status: number) => {});

		const { findByRole } = render(<TaskStatusPickerSync
			status={2}
			setStatus={saveSpy}
			taskId={1}
		/>);

		const editButton = await findByRole('button', {
			name: `In progress (click to edit)`,
		});
		expect(editButton).toBeInTheDocument();

		await user.click(editButton);

		const completedStatusButton = await findByRole('button', {
			name: 'Completed',
		});
		expect(completedStatusButton).toBeInTheDocument();

		await user.click(completedStatusButton);
		expect(saveSpy).toHaveBeenCalledTimes(1);
		expect(saveSpy).toHaveBeenCalledWith(3);

	});

	test('can remove a task entirely', async () => {
		const user = userEvent.setup();
		const saveSpy = jest.fn(async (_saveActions?: readonly SaveAction[]) => {});
		addCommandListener(Command.DATA_SAVE, saveSpy);

		const { findByRole } = render(<TaskStatusPickerSync
			status={2}
			setStatus={async () => {}}
			taskId={1}
		/>);

		const editButton = await findByRole('button', {
			name: `In progress (click to edit)`,
		});
		expect(editButton).toBeInTheDocument();

		await user.click(editButton);

		const deleteButton = await findByRole('button', {
			name: 'Delete task',
		});
		expect(deleteButton).toBeInTheDocument();

		await user.click(deleteButton);

		const confirmButton = await findByRole('button', {
			name: 'Confirm',
		});

		await user.click(confirmButton);
		expect(saveSpy).toHaveBeenCalledTimes(1);
		expect(saveSpy).toHaveBeenCalledWith([{
			type: SaveType.TASK_DELETE,
			id: 1,
		}]);
	});
});
