import * as z from 'zod/mini';

import { isZodSchemaType } from 'utils';
import { IconName } from 'types/IconName';

const daySchema = z.intersection(
	z.readonly(
		z.object({
			id: z.number(),
			year: z.number(),
			month: z.number(),
			day: z.number(),
		})
	),
	z.object({
		note: z.string(),
	}),
);

const taskSchema = z.intersection(
	z.readonly(
		z.object({
			id: z.number(),
		}),
	),
	z.object({
		name: z.string(),
		note: z.string(),
		sortIndex: z.nullable(z.number()),
	}),
);

const dayTaskSchema = z.intersection(
	z.readonly(
		z.object({
			id: z.number(),
			day: z.number(),
			task: z.number(),
		}),
	),
	z.object({
		note: z.string(),
		summary: z.nullable(z.string()),
		sortIndex: z.nullable(z.number()),
		status: z.number(),
	}),
);

const statusSchema = z.intersection(
	z.readonly(
		z.object({
			id: z.readonly(z.number()),
		}),
	),
	z.object({
		/** A human-readable name for this status, in sentence case */
		name: z.string(),
		/** The name of an icon use when representing this task as an icon */
		icon: z.enum(IconName),
		/** A CSS colour to use when representing this task as an icon */
		colour: z.string(),
		/** Whether or not a task with this status should be considered "completed" */
		completed: z.boolean(),
	}),
);

const templateSchema = z.intersection(
	z.readonly(
		z.object({
			id: z.number(),
			/** kebab-case alias derived from name */
			alias: z.string(),
		}),
	),
	z.object({
		name: z.string(),
		definition: z.string(),
		sortIndex: z.nullable(z.number()),
	}),
);

const imageSchema = z.intersection(
	z.readonly(
		z.object({
			id: z.number(),
			hash: z.string(),
		}),
	),
	z.object({
		file: z.instanceof(Blob),
	}),
);

export const databaseDataSchemaV2_0_0 = z.object({
	day: z.record(
		z.number(),
		daySchema,
	),
	task: z.record(
		z.number(),
		taskSchema,
	),
	day_task: z.record(
		z.number(),
		dayTaskSchema,
	),
	status: z.record(
		z.number(),
		statusSchema,
	),
	template: z.record(
		z.number(),
		templateSchema,
	),
	image: z.record(
		z.number(),
		imageSchema,
	),
});

export type DatabaseDataV2_0_0 = z.infer<typeof databaseDataSchemaV2_0_0>;

export const isDatabaseDataV2_0_0 = isZodSchemaType(databaseDataSchemaV2_0_0);
