import { describe, expect, it, vi } from 'vitest'

import { AbstractService } from '../src/index.js'
import Mel from '../src/Mel.js'
import ClockService from '../src/services/ClockService.js'
import { configDir, silentLogger } from './helpers.js'

class CounterService extends AbstractService
{
	public count = 0
}

describe('ServicesManager', () =>
	{
		const bot = new Mel({ appPath: configDir({}), logLevel: 'FATAL' })
		bot.loadService('counter', CounterService, false)

		it('gets a service by class, typed as an instance of it', () =>
			{
				const counter = bot.services.get(CounterService)
				expect(counter).toBeInstanceOf(CounterService)
				expect(counter?.count).toBe(0)
				expect(bot.services.get(ClockService)).toBeInstanceOf(ClockService)
			})

		it('still gets a service by name', () =>
			{
				expect(bot.services.get('counter')).toBe(bot.services.get(CounterService))
			})

		it('returns undefined, or throws with require, for a missing service', () =>
			{
				class MissingService extends AbstractService {}
				expect(bot.services.get(MissingService)).toBeUndefined()
				expect(() => bot.services.require(MissingService)).toThrow('Service not found: MissingService')
				expect(bot.services.require(CounterService).count).toBe(0)
			})
	
		it('logs a loaded service by its name, before enabling it', () =>
			{
				const logger = silentLogger()
				const info = vi.spyOn(logger, 'info')
				const other = new Mel({ appPath: configDir({}), logger })
				info.mockClear()
				other.loadService('counter', CounterService, true)
				expect(info.mock.calls.map(([message]) => message)).toEqual([
					'Loaded service: counter',
					'Enabled service: counter',
				])
			})
	})
