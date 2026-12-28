import type { EnumTypeOf } from 'twirly-types';

export const AsyncActionStateType = {
	INITIAL: 'initial',
	ERROR: 'error',
	SUCCESS: 'success',
} as const;
export type AsyncActionStateType = EnumTypeOf<typeof AsyncActionStateType>;
