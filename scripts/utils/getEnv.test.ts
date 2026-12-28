import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import {
	existsSync,
	linkSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	unlinkSync,
	writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pid } from 'node:process';
import {
	afterEach,
	beforeEach,
	describe,
	it,
} from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { getEnv } from './getEnv.ts';

const execFileAsync = promisify(execFile);
const getEnvModuleUrl = new URL('./getEnv.ts', import.meta.url).href;
const envKeys = ['MODE', 'PORT', 'NEXT', 'SHOW_FPS'] as const;

describe('getEnv', () => {
	let tempDir: string;
	let savedEnv: Record<string, string | undefined>;

	beforeEach(() => {
		tempDir = mkdtempSync(join(tmpdir(), 'orange-twist-getenv-'));
		savedEnv = {};
		for (const key of envKeys) {
			savedEnv[key] = process.env[key];
			delete process.env[key];
		}
	});

	afterEach(() => {
		for (const key of envKeys) {
			if (savedEnv[key] === undefined) {
				delete process.env[key];
			} else {
				process.env[key] = savedEnv[key];
			}
		}
		rmSync(tempDir, { recursive: true, force: true });
	});

	it('creates a default .env file when missing and loads its values', () => {
		const envPath = join(tempDir, '.env');
		const env = getEnv(envPath);

		assert.equal(env.MODE, 'development');
		assert.equal(env.PORT, '8080');
		assert.equal(env.NEXT, 'false');
		assert.equal(env.SHOW_FPS, 'false');

		const files = readdirSync(tempDir);
		assert.deepEqual(files, ['.env']);
		assert.match(readFileSync(envPath, 'utf8'), /PORT = "8080"/);
	});

	it('loads an existing .env file without overwriting it', () => {
		const envPath = join(tempDir, '.env');
		const customEnv = 'MODE = "production"\nPORT = "3000"\nNEXT = true\nSHOW_FPS = true\n';
		writeFileSync(envPath, customEnv);

		const env = getEnv(envPath);

		assert.equal(env.MODE, 'production');
		assert.equal(env.PORT, '3000');
		assert.equal(env.NEXT, 'true');
		assert.equal(env.SHOW_FPS, 'true');
		assert.equal(readFileSync(envPath, 'utf8'), customEnv);
	});

	it('does not overwrite environment variables that are already set', () => {
		const envPath = join(tempDir, '.env');
		process.env.MODE = 'production';
		process.env.NEXT = 'true';

		const env = getEnv(envPath);

		assert.equal(env.MODE, 'production');
		assert.equal(env.NEXT, 'true');
		assert.equal(env.PORT, '8080');
		assert.equal(env.SHOW_FPS, 'false');
	});

	it('loads .env reliably across concurrent processes when .env does not yet exist', async () => {
		const envPath = join(tempDir, '.env');
		const childEnv: NodeJS.ProcessEnv = { ...process.env };
		for (const key of envKeys) {
			delete childEnv[key];
		}

		const script = `
			import { getEnv } from ${JSON.stringify(getEnvModuleUrl)};
			const env = getEnv(${JSON.stringify(envPath)});
			console.log(JSON.stringify({ MODE: env.MODE, PORT: env.PORT, NEXT: env.NEXT, SHOW_FPS: env.SHOW_FPS }));
		`;

		const results = await Promise.all(
			Array.from({ length: 4 }, () => execFileAsync(
				process.execPath,
				['--input-type=module', '-e', script],
				{
					cwd: fileURLToPath(new URL('../..', import.meta.url)),
					env: childEnv,
				}
			))
		);

		for (const { stdout } of results) {
			const lines = stdout.trim().split(/\r?\n/);
			const parsed = JSON.parse(lines[lines.length - 1]) as Record<string, string>;
			assert.equal(parsed.MODE, 'development');
			assert.equal(parsed.PORT, '8080');
			assert.equal(parsed.NEXT, 'false');
			assert.equal(parsed.SHOW_FPS, 'false');
		}

		const files = readdirSync(tempDir);
		assert.deepEqual(files, ['.env']);
	});

	it('does not mask temp-file EEXIST or delete a colliding temp file', () => {
		const envPath = join(tempDir, '.env');
		const fixedUuid = '00000000-0000-0000-0000-000000000001' as const;
		const collidingTempPath = `${envPath}.${pid}.${fixedUuid}.tmp`;
		writeFileSync(collidingTempPath, 'pre-existing-content');

		let unlinkCalled = false;

		assert.throws(
			() => getEnv(envPath, {
				existsSync,
				writeFileSync,
				linkSync,
				unlinkSync: (path) => {
					unlinkCalled = true;
					unlinkSync(path);
				},
				randomUUID: () => fixedUuid,
			}),
			(error: unknown) => (error as NodeJS.ErrnoException).code === 'EEXIST'
		);

		assert.equal(unlinkCalled, false);
		assert.equal(existsSync(envPath), false);
		assert.equal(existsSync(collidingTempPath), true);
		assert.equal(readFileSync(collidingTempPath, 'utf8'), 'pre-existing-content');
	});

	it('propagates non-EEXIST linkSync errors without direct-writing .env and cleans up temp file', () => {
		const envPath = join(tempDir, '.env');
		const fixedUuid = '00000000-0000-0000-0000-000000000002' as const;
		const expectedTempPath = `${envPath}.${pid}.${fixedUuid}.tmp`;
		const writeTargets: string[] = [];

		assert.throws(
			() => getEnv(envPath, {
				existsSync,
				writeFileSync: ((path, data, options) => {
					writeTargets.push(String(path));
					return writeFileSync(path, data, options);
				}) as typeof writeFileSync,
				linkSync: () => {
					const err = new Error('Hard links not supported') as NodeJS.ErrnoException;
					err.code = 'ENOTSUP';
					throw err;
				},
				unlinkSync,
				randomUUID: () => fixedUuid,
			}),
			(error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOTSUP'
		);

		assert.deepEqual(writeTargets, [expectedTempPath]);
		assert.equal(existsSync(envPath), false);
		assert.deepEqual(readdirSync(tempDir), []);
	});
});
