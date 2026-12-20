import { useCallback, useEffect } from 'preact/hooks';

import { Command } from 'types/Command';
import { registerCommand, useCommand } from 'registers/commands';
import {
	KeyboardShortcutName,
	registerKeyboardShortcut,
	useKeyboardShortcut,
} from 'registers/keyboard-shortcuts';

import { save, type SaveAction } from 'database';

import * as ui from 'ui';

/**
 * Register the "Save data" command and its keyboard shortcut.
 */
export function useCommandDataSave(): void {
	useEffect(() => {
		registerCommand(Command.DATA_SAVE, { name: 'Save data' });
	}, []);

	registerKeyboardShortcut(
		KeyboardShortcutName.DATA_SAVE,
		[{
			key: 's',
			ctrl: true,
			shift: false,
		}],
	);

	/**
	 * Save all data, while giving the user feedback.
	 */
	const saveData = useCallback(
		async (saveActions?: readonly SaveAction[]) => {
			const id = 'saving';

			if (
				typeof saveActions === 'undefined' ||
				saveActions.length === 0
			) {
				ui.alert('Nothing to save');
				return;
			}

			ui.alert('Saving...', { id, duration: null, loading: true });

			const controller = new AbortController();
			const { signal } = controller;
			window.addEventListener('beforeunload', (e) => e.preventDefault(), { signal });

			try {
				await save(saveActions);
				ui.alert('Saved', {
					duration: 2000,
					id,
				});
			} catch (e) {
				ui.alert('Failed to save', {
					id,
					duration: null,
					dismissible: true,
				});
				console.error(e);
			}
			controller.abort();
		},
		[]
	);

	useCommand(Command.DATA_SAVE, saveData);

	useKeyboardShortcut(KeyboardShortcutName.DATA_SAVE, Command.DATA_SAVE);
}
