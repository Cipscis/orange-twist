import { useEffect } from 'preact/hooks';

import { exportBackup } from 'database';

import { Command } from 'types/Command';
import { registerCommand, useCommand } from 'registers/commands';
import {
	KeyboardShortcutName,
	registerKeyboardShortcut,
	useKeyboardShortcut,
} from 'registers/keyboard-shortcuts';

/**
 * Register the "Export data" command.
 */
export function useCommandDataExport(): void {
	useEffect(() => {
		registerCommand(Command.DATA_EXPORT, { name: 'Export data' });
	}, []);

	registerKeyboardShortcut(
		KeyboardShortcutName.DATA_EXPORT,
		[{
			key: 's',
			ctrl: true,
			shift: true,
		}],
	);

	useCommand(Command.DATA_EXPORT, exportBackup);
	useKeyboardShortcut(KeyboardShortcutName.DATA_EXPORT, Command.DATA_EXPORT);
}
