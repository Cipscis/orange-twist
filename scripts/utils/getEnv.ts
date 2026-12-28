import { randomUUID } from 'node:crypto';
import {
	existsSync,
	linkSync,
	unlinkSync,
	writeFileSync,
} from 'node:fs';
import {
	loadEnvFile,
	pid,
} from 'node:process';

const defaultEnv = `MODE = "development"
PORT = "8080"
NEXT = false
SHOW_FPS = false`;

export interface GetEnvFsOps {
	existsSync: typeof existsSync;
	writeFileSync: typeof writeFileSync;
	linkSync: typeof linkSync;
	unlinkSync: typeof unlinkSync;
	randomUUID: typeof randomUUID;
}

const defaultFsOps: GetEnvFsOps = {
	existsSync,
	writeFileSync,
	linkSync,
	unlinkSync,
	randomUUID,
};

function createDefaultEnvFile(envPath: string, fsOps: GetEnvFsOps): void {
	const tempPath = `${envPath}.${pid}.${fsOps.randomUUID()}.tmp`;
	let tempCreated = false;

	try {
		fsOps.writeFileSync(tempPath, defaultEnv, { flag: 'wx' });
		tempCreated = true;

		try {
			fsOps.linkSync(tempPath, envPath);
			console.log('Creating default .env file');
		} catch (e) {
			if ((e as NodeJS.ErrnoException).code !== 'EEXIST') {
				throw e;
			}
		}
	} finally {
		if (tempCreated) {
			try {
				fsOps.unlinkSync(tempPath);
			} catch {
				// Ignore cleanup errors if the temp file was already removed
			}
		}
	}
}

function init(envPath: string, fsOps: GetEnvFsOps): void {
	if (!fsOps.existsSync(envPath)) {
		createDefaultEnvFile(envPath, fsOps);
	}

	loadEnvFile(envPath);
}

export function getEnv(
	envPath: string = '.env',
	fsOps: GetEnvFsOps = defaultFsOps
): Partial<Record<string, string>> {
	init(envPath, fsOps);

	return process.env;
}
