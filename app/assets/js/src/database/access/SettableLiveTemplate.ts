import { AsyncActionStateType, SettableLiveData } from 'utils/asyncAction';
import { measureAction } from 'dev/profiling';

import { fireCommand } from 'registers/commands';
import { Command } from 'types/Command';

import type { Template } from '../types';

import { ChangeEntityType, ChangeType } from './types';
import { addChangeListener } from './liveAccessManager';
import { SaveType } from './SaveAction';
import { loadTemplate } from './load';
import { requestDBIdleCallback } from './requestDBIdleCallback';

/**
 * Provides live access to a settable template.
 */
export class SettableLiveTemplate extends SettableLiveData<Template> {
	constructor(templateId: number) {
		super({
			optimistic: true,
			async getData(_options) {
				const template = await loadTemplate(templateId);

				if (template === null) {
					throw new Error(`Could not find template with ID ${templateId}`);
				}

				return template;
			},
			async setData(_options, template) {
				await fireCommand(Command.DATA_SAVE, [{
					type: SaveType.TEMPLATE,
					id: templateId,
					template,
				}]);
			},
			observeState(getData, state, signal) {
				const changeEntity = {
					type: ChangeEntityType.TEMPLATE,
					id: templateId,
				};

				if (state.type === AsyncActionStateType.ERROR) {
					addChangeListener(
						ChangeType.ADD,
						changeEntity,
						() => getData(),
						{ signal },
					);
				} else if (state.type === AsyncActionStateType.SUCCESS) {
					addChangeListener(
						ChangeType.CHANGE,
						changeEntity,
						() => getData(),
						{ signal },
					);

					addChangeListener(
						ChangeType.DELETE,
						changeEntity,
						() => requestDBIdleCallback(getData, { signal, priority: 'low' }),
						{ signal },
					);
				}
			},
		});

		measureAction(`template ${templateId}`, this.getter);
	}
}
