import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterEach } from 'vitest'

import Logger from '../src/logger/Logger.js'
import LogLevel from '../src/logger/LogLevel.js'

const tempDirs: string[] = []

/** Temporary directory, removed after each test */
export function tempDir(): string
{
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'discord-mel-'))
	tempDirs.push(dir)
	return dir
}

afterEach(() =>
	{
		for (const dir of tempDirs.splice(0))
			fs.rmSync(dir, { recursive: true, force: true })
	})

/** Logger printing nothing, to keep the test output clean */
export function silentLogger(): Logger
{
	return new Logger(undefined, LogLevel.FATAL + 1 as LogLevel, false)
}

/** Write a config file in a new temporary directory, returns the directory */
export function configDir(config: object): string
{
	const dir = tempDir()
	fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify(config))
	return dir
}
