import fs from 'node:fs'

import { describe, expect, it } from 'vitest'

import { Bot, DefaultConfig, DefaultDB, DefaultState } from '../src/index.js'
import { tempDir } from './helpers.js'

describe('bot without files', () =>
	{
		it('uses the config option alone with configFile set to null', async () =>
			{
				const appPath = tempDir()
				const bot = new Bot({ appPath, configFile: null, logLevel: 'FATAL', config: { token: 'token', custom: { list: [1] } } })

				expect(bot.config).toBeInstanceOf(DefaultConfig)
				expect(bot.config.token).toBe('token')
				expect(bot.config.custom).toEqual({ list: [1] })

				// Without a stateFile, the state is kept in memory
				expect(bot.state).toBeInstanceOf(DefaultState)
				expect(bot.state.db).toBeInstanceOf(DefaultDB)
				await bot.state.setState(db => { db.value = 1 })
				expect(bot.state.db.value).toBe(1)
				expect(fs.readdirSync(appPath)).toEqual([])
			})
	})
