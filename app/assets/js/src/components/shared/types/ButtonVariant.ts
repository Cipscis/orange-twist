import type { EnumTypeOf } from 'twirly-types';

export const ButtonVariant = {
	PRIMARY: 'primary',
	SECONDARY: 'secondary',
} as const;
export type ButtonVariant = EnumTypeOf<typeof ButtonVariant>;
