import fs from 'node:fs'
import path from 'node:path'

import { afterEach, describe, expect, it, vi } from 'vitest'

import Mel from '../src/Mel.js'
import { configDir } from './helpers.js'

afterEach(() => { vi.restoreAllMocks() })

describe('Mel.stop', () =>
	{
		it('disables services, saves the state and destroys the client', async () =>
			{
				const bot = new Mel({ appPath: configDir({ stateFile: 'state.json' }), logLevel: 'FATAL' })
				const clock = bot.services.get('clock')!
				clock.enable()
				const destroy = vi.spyOn(bot.client, 'destroy')
				bot.state.db.saved = true

				await bot.stop()
				expect(clock.isEnabled()).toBe(false)
				expect(destroy).toHaveBeenCalledTimes(1)
				expect(JSON.parse(fs.readFileSync(path.join(bot.config.absPath, 'state.json'), 'utf8')).saved).toBe(true)

				await bot.stop()
				expect(destroy).toHaveBeenCalledTimes(1)
			})
	})

describe('handleProcessEvents', () =>
	{
		const events = ['unhandledRejection', 'uncaughtException', 'SIGINT', 'SIGTERM']
		const counts = () => events.map(event => process.listenerCount(event))

		it('is off by default', () =>
			{
				const before = counts()
				new Mel({ appPath: configDir({}), logLevel: 'FATAL' })
				expect(counts()).toEqual(before)
			})

		it('logs unhandled rejections, and removes its listeners when the bot stops', async () =>
			{
				const before = counts()
				const bot = new Mel({ appPath: configDir({}), logLevel: 'FATAL', handleProcessEvents: true })
				expect(counts()).toEqual(before.map(count => count + 1))
				expect((bot.config as any).handleProcessEvents).toBeUndefined()

				const error = vi.spyOn(bot.logger, 'error')
				process.emit('unhandledRejection', new Error('rejected'), Promise.resolve())
				expect(error).toHaveBeenCalledWith('Unhandled promise rejection.', 'Process', expect.objectContaining({ message: 'rejected' }))

				await bot.stop()
				expect(counts()).toEqual(before)
			})

		it('stops the bot and exits on SIGTERM', async () =>
			{
				const exit = vi.spyOn(process, 'exit').mockImplementation((() => {}) as never)
				const bot = new Mel({ appPath: configDir({}), logLevel: 'FATAL', handleProcessEvents: true })
				const stop = vi.spyOn(bot, 'stop')

				process.emit('SIGTERM', 'SIGTERM')
				await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(0))
				expect(stop).toHaveBeenCalled()
			})
	})
