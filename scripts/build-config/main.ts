import type { BuildOptions } from 'esbuild';

import { getEnv } from '../utils/index.ts';
import { dist, src } from './paths.ts';

import packageJson from '../../package.json' with { type: 'json' };

const env = getEnv();

const {
	MODE,
	SHOW_FPS,
	NEXT,
	COMMIT_HASH,
} = env;
const isDev = MODE === 'development';
const isNext = isDev || NEXT === 'true';
const showFps = Boolean(SHOW_FPS && SHOW_FPS !== 'false');

const version = packageJson.version +
	(isNext ? '-next' : '') +
	(COMMIT_HASH ? `-${COMMIT_HASH.substring(0, 8)}` : '');

const versionLink = COMMIT_HASH
	? `https://github.com/Cipscis/orange-twist/commit/${COMMIT_HASH}`
	: 'https://github.com/Cipscis/orange-twist/blob/main/CHANGELOG.md';

export const config: BuildOptions = {
	entryPoints: [
		`${src}/priority.ts`,
		`${src}/enhancements.ts`,
		`${src}/pages/main.tsx`,
		`${src}/pages/task.tsx`,
		`${src}/pages/help.tsx`,

		`${src}/pages/404.tsx`,
		`${src}/pages/408.tsx`,
	],
	outdir: dist,
	bundle: true,
	sourcemap: 'linked',
	metafile: true,
	minify: !isDev,
	define: {
		['__VERSION__']: JSON.stringify(version),
		['__VERSION_LINK__']: JSON.stringify(versionLink),
		['__IS_DEV__']: JSON.stringify(isDev),
		['__IS_NEXT__']: JSON.stringify(isNext),
		['__SHOW_FPS_COUNTER__']: JSON.stringify(showFps),
	},
};
