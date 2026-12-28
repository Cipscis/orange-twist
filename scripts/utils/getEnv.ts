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

function createDefaultEnvFile(envPath: string): void {
	const tempPath = `${envPath}.${pid}.${Math.random().toString(36).slice(2)}.tmp`;

	try {
		writeFileSync(tempPath, defaultEnv, { flag: 'wx' });
		linkSync(tempPath, envPath);
		console.log('Creating default .env file');
	} catch (e) {
		const error = e as NodeJS.ErrnoException;
		if (error.code === 'EEXIST') {
			// Another process created the .env file first
			return;
		}

		// Fall back if hard links are unsupported on the current filesystem
		try {
			writeFileSync(envPath, defaultEnv, { flag: 'wx' });
			console.log('Creating default .env file');
		} catch (fallbackError) {
			if ((fallbackError as NodeJS.ErrnoException).code !== 'EEXIST') {
				throw fallbackError;
			}
		}
	} finally {
		try {
			unlinkSync(tempPath);
		} catch {
			// Ignore if temp file was never created or already removed
		}
	}
}

function init(envPath: string): void {
	if (!existsSync(envPath)) {
		createDefaultEnvFile(envPath);
	}

	loadEnvFile(envPath);
}

export function getEnv(envPath: string = '.env'): Partial<Record<string, string>> {
	init(envPath);

	return process.env;
}
